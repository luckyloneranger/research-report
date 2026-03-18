import asyncio
import logging
import time
from datetime import datetime, timezone

import httpx
import redis.asyncio as aioredis
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.db import async_session, engine
from app.models.research_job import ResearchJob, ResearchJobStatus
from app.models.report import Report
from app.models.opportunity import Opportunity
from app.services.report_generator import ReportGeneratorService
from app.services.opportunity_extractor import OpportunityExtractorService

logger = logging.getLogger("worker")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")

STREAM_NAME = "research_jobs"
GROUP_NAME = "workers"
CONSUMER_NAME = "worker-1"


class AsyncResearchWorker:
    def __init__(self):
        self.redis: aioredis.Redis | None = None
        self.http_client: httpx.AsyncClient | None = None
        self.report_generator = ReportGeneratorService()
        self.opportunity_extractor = OpportunityExtractorService()
        self.active_tasks: dict[str, asyncio.Task] = {}

    async def start(self):
        self.redis = aioredis.from_url(settings.redis_url)
        self.http_client = httpx.AsyncClient(timeout=30.0)

        # Create consumer group if not exists
        try:
            await self.redis.xgroup_create(STREAM_NAME, GROUP_NAME, id="0", mkstream=True)
        except aioredis.ResponseError as e:
            if "BUSYGROUP" not in str(e):
                raise

        logger.info("Worker started. Listening on stream '%s'", STREAM_NAME)

        try:
            while True:
                # Read from stream (block for up to 1 second)
                messages = await self.redis.xreadgroup(
                    GROUP_NAME, CONSUMER_NAME,
                    {STREAM_NAME: ">"},
                    count=10,
                    block=1000,
                )

                if messages:
                    for stream, entries in messages:
                        for msg_id, data in entries:
                            job_id = data.get(b"job_id", data.get("job_id"))
                            if isinstance(job_id, bytes):
                                job_id = job_id.decode()
                            if job_id:
                                logger.info("Received job %s", job_id)
                                task = asyncio.create_task(self.process_job(job_id, msg_id))
                                self.active_tasks[job_id] = task
                                task.add_done_callback(lambda t, jid=job_id: self.active_tasks.pop(jid, None))

                # Log active task count periodically
                if self.active_tasks:
                    logger.info("Active research jobs: %d", len(self.active_tasks))

        except asyncio.CancelledError:
            logger.info("Worker shutting down...")
        finally:
            # Wait for active tasks
            if self.active_tasks:
                logger.info("Waiting for %d active tasks...", len(self.active_tasks))
                await asyncio.gather(*self.active_tasks.values(), return_exceptions=True)
            if self.http_client:
                await self.http_client.aclose()
            if self.redis:
                await self.redis.aclose()

    async def process_job(self, job_id: str, msg_id: bytes):
        async with async_session() as session:
            try:
                job = await session.get(ResearchJob, job_id)
                if not job:
                    logger.error("Job %s not found", job_id)
                    await self.redis.xack(STREAM_NAME, GROUP_NAME, msg_id)
                    return

                # Step 1: Start Gemini research
                job.status = ResearchJobStatus.researching
                job.started_at = datetime.now(timezone.utc)
                await session.commit()
                logger.info("Job %s: starting research for '%s'", job_id, job.topic)

                # Idempotent: if already has interaction_id but no raw_research, skip start
                if not job.gemini_interaction_id or job.raw_research:
                    interaction = await self._start_research(job.topic, job.context)
                    job.gemini_interaction_id = interaction["interaction_id"]
                    await session.commit()
                    logger.info("Job %s: Gemini interaction started: %s", job_id, interaction["interaction_id"])

                # Step 2: Poll until complete
                poll_start = time.time()
                poll = None
                while True:
                    if time.time() - poll_start > settings.polling_timeout_seconds:
                        job.status = ResearchJobStatus.failed
                        job.error = "Research polling timed out"
                        job.completed_at = datetime.now(timezone.utc)
                        await session.commit()
                        logger.error("Job %s: polling timed out", job_id)
                        await self.redis.xack(STREAM_NAME, GROUP_NAME, msg_id)
                        return

                    poll = await self._poll_status(job.gemini_interaction_id)

                    if poll["status"] == "completed":
                        job.raw_research = {"text": poll["report_text"]}
                        await session.commit()
                        logger.info("Job %s: research completed", job_id)
                        break
                    elif poll["status"] in ("failed", "cancelled"):
                        job.status = ResearchJobStatus.failed
                        job.error = f"Gemini research {poll['status']}"
                        job.completed_at = datetime.now(timezone.utc)
                        await session.commit()
                        logger.error("Job %s: Gemini research %s", job_id, poll["status"])
                        await self.redis.xack(STREAM_NAME, GROUP_NAME, msg_id)
                        return

                    await asyncio.sleep(10)  # Non-blocking sleep

                # Step 3: Generate structured report
                job.status = ResearchJobStatus.generating
                await session.commit()
                logger.info("Job %s: generating structured report", job_id)

                report_data = await asyncio.to_thread(
                    self.report_generator.generate_report, poll["report_text"], job.topic
                )

                report = Report(
                    research_job_id=job.id,
                    title=report_data["title"],
                    summary=report_data.get("summary"),
                    content={
                        "sections": report_data.get("sections", []),
                        "sources": report_data.get("sources", []),
                    },
                    metadata_={"source_count": len(report_data.get("sources", []))},
                )
                session.add(report)
                await session.flush()
                logger.info("Job %s: report created with id %s", job_id, report.id)

                # Step 4: Extract opportunities
                opps = self.opportunity_extractor.extract(report_data)
                for opp_data in opps:
                    opp = Opportunity(
                        report_id=report.id,
                        title=opp_data["title"],
                        description=opp_data["description"],
                        category=opp_data.get("category"),
                        confidence=opp_data.get("confidence"),
                        impact=opp_data.get("impact"),
                    )
                    session.add(opp)

                logger.info("Job %s: extracted %d opportunities", job_id, len(opps))

                job.status = ResearchJobStatus.reviewing
                job.completed_at = datetime.now(timezone.utc)
                await session.commit()
                logger.info("Job %s: completed successfully", job_id)

            except Exception as e:
                logger.exception("Job %s: failed with error: %s", job_id, e)
                try:
                    job.status = ResearchJobStatus.failed
                    job.error = str(e)
                    job.completed_at = datetime.now(timezone.utc)
                    await session.commit()
                except Exception:
                    pass
            finally:
                await self.redis.xack(STREAM_NAME, GROUP_NAME, msg_id)

    async def _start_research(self, topic: str, context: str | None) -> dict:
        """Start Gemini deep research via HTTP (non-blocking)."""
        prompt = topic
        if context:
            prompt = f"{topic}\n\nAdditional context: {context}"

        response = await self.http_client.post(
            "https://generativelanguage.googleapis.com/v1beta/interactions",
            params={"key": settings.gemini_api_key},
            json={
                "input": prompt,
                "agent": settings.gemini_agent,
                "background": True,
            },
        )
        response.raise_for_status()
        data = response.json()
        return {
            "interaction_id": data["id"],
            "status": data.get("status", "processing"),
        }

    async def _poll_status(self, interaction_id: str) -> dict:
        """Poll Gemini interaction status via HTTP (non-blocking)."""
        response = await self.http_client.get(
            f"https://generativelanguage.googleapis.com/v1beta/interactions/{interaction_id}",
            params={"key": settings.gemini_api_key},
        )
        response.raise_for_status()
        data = response.json()
        result = {"status": data.get("status", "processing")}

        if data.get("status") == "completed" and data.get("outputs"):
            result["report_text"] = data["outputs"][-1].get("text", "")

        return result


async def main():
    worker = AsyncResearchWorker()
    await worker.start()


if __name__ == "__main__":
    asyncio.run(main())
