import time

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
            return {"error": "Job not found"}

        try:
            # Step 1: Start Gemini research
            job.status = ResearchJobStatus.researching
            session.commit()

            import asyncio
            loop = asyncio.new_event_loop()
            result = loop.run_until_complete(
                gemini_service.start_research(job.topic, job.context)
            )
            job.gemini_interaction_id = result["interaction_id"]
            session.commit()

            # Step 2: Poll until complete
            while True:
                poll = loop.run_until_complete(
                    gemini_service.poll_status(result["interaction_id"])
                )
                if poll["status"] == "completed":
                    job.raw_research = {"text": poll["report_text"]}
                    session.commit()
                    break
                elif poll["status"] in ("failed", "cancelled"):
                    job.status = ResearchJobStatus.failed
                    job.error = f"Gemini research {poll['status']}"
                    session.commit()
                    return {"error": job.error}
                time.sleep(10)

            # Step 3: Generate structured report
            job.status = ResearchJobStatus.generating
            session.commit()

            report_data = loop.run_until_complete(
                report_generator.generate_report(poll["report_text"], job.topic)
            )
            loop.close()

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

            job.status = ResearchJobStatus.reviewing
            session.commit()

            return {"job_id": str(job.id), "report_id": str(report.id)}

        except Exception as exc:
            job.status = ResearchJobStatus.failed
            job.error = str(exc)
            session.commit()
            raise self.retry(exc=exc, countdown=60)
