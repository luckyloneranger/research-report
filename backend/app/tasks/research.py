import logging
import time
from datetime import datetime

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.celery_app import celery_app
from app.config import settings
from app.models.research_job import ResearchJob, ResearchJobStatus
from app.models.report import Report
from app.models.opportunity import Opportunity
from app.services.gemini import GeminiResearchService
from app.services.report_generator import ReportGeneratorService
from app.services.opportunity_extractor import OpportunityExtractorService

logger = logging.getLogger(__name__)

# Sync engine for Celery (Celery doesn't support asyncio natively)
sync_db_url = settings.database_url.replace("+asyncpg", "+psycopg2")
sync_engine = create_engine(sync_db_url)

gemini_service = GeminiResearchService()
report_generator = ReportGeneratorService()
opportunity_extractor = OpportunityExtractorService()


@celery_app.task(bind=True, max_retries=3)
def run_deep_research(self, job_id: str):
    with Session(sync_engine) as session:
        job = session.get(ResearchJob, job_id)
        if not job:
            logger.error("Job %s not found", job_id)
            return {"error": "Job not found"}

        # Set celery task id for tracking
        job.celery_task_id = self.request.id
        session.commit()

        try:
            # Idempotent retry: if interaction already started but no raw_research, resume polling
            if job.gemini_interaction_id and job.raw_research is None:
                logger.info("Job %s: resuming polling for interaction %s", job_id, job.gemini_interaction_id)
                interaction_id = job.gemini_interaction_id
            else:
                # Step 1: Start Gemini research
                logger.info("Job %s: starting research for topic '%s'", job_id, job.topic)
                job.status = ResearchJobStatus.researching
                job.started_at = datetime.utcnow()
                session.commit()

                result = gemini_service.start_research(job.topic, job.context)
                interaction_id = result["interaction_id"]
                job.gemini_interaction_id = interaction_id
                session.commit()
                logger.info("Job %s: Gemini interaction started: %s", job_id, interaction_id)

            # Step 2: Poll until complete (with timeout)
            poll_start = time.time()
            while True:
                if time.time() - poll_start > settings.polling_timeout_seconds:
                    logger.error("Job %s: polling timed out after %ds", job_id, settings.polling_timeout_seconds)
                    job.status = ResearchJobStatus.failed
                    job.error = "Research polling timed out"
                    job.completed_at = datetime.utcnow()
                    session.commit()
                    return {"error": job.error}

                poll = gemini_service.poll_status(interaction_id)
                if poll["status"] == "completed":
                    job.raw_research = {"text": poll["report_text"]}
                    session.commit()
                    logger.info("Job %s: research completed", job_id)
                    break
                elif poll["status"] in ("failed", "cancelled"):
                    job.status = ResearchJobStatus.failed
                    job.error = f"Gemini research {poll['status']}"
                    job.completed_at = datetime.utcnow()
                    session.commit()
                    logger.error("Job %s: Gemini research %s", job_id, poll["status"])
                    return {"error": job.error}
                time.sleep(10)

            # Step 3: Generate structured report
            logger.info("Job %s: generating structured report", job_id)
            job.status = ResearchJobStatus.generating
            session.commit()

            report_data = report_generator.generate_report(poll["report_text"], job.topic)

            report = Report(
                research_job_id=job.id,
                title=report_data["title"],
                summary=report_data.get("summary"),
                content={
                    "sections": report_data.get("sections", []),
                    "sources": report_data.get("sources", []),
                },
                metadata_={
                    "source_count": len(report_data.get("sources", [])),
                },
            )
            session.add(report)
            session.flush()
            logger.info("Job %s: report created with id %s", job_id, report.id)

            # Step 4: Extract opportunities
            opps = opportunity_extractor.extract(report_data)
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
            job.completed_at = datetime.utcnow()
            session.commit()

            logger.info("Job %s: completed successfully", job_id)
            return {"job_id": str(job.id), "report_id": str(report.id)}

        except Exception as exc:
            logger.exception("Job %s: failed with error: %s", job_id, exc)
            job.status = ResearchJobStatus.failed
            job.error = str(exc)
            job.completed_at = datetime.utcnow()
            session.commit()
            raise self.retry(exc=exc, countdown=60)
