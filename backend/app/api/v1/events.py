import asyncio
import json
from uuid import UUID

from fastapi import APIRouter, Depends
from sse_starlette.sse import EventSourceResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.models.research_job import ResearchJob

router = APIRouter(prefix="/events", tags=["events"])


@router.get("/research/{job_id}")
async def research_progress(
    job_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    async def event_generator():
        last_status = None
        while True:
            # Refresh session to get latest data
            async with db.begin():
                job = await db.get(ResearchJob, job_id)
                if not job:
                    yield {"event": "error", "data": json.dumps({"error": "Job not found"})}
                    return

                current_status = job.status.value
                if current_status != last_status:
                    last_status = current_status
                    yield {
                        "event": "status",
                        "data": json.dumps({
                            "job_id": str(job.id),
                            "status": current_status,
                            "topic": job.topic,
                        }),
                    }

                if current_status in ("completed", "failed", "reviewing"):
                    yield {
                        "event": "done",
                        "data": json.dumps({
                            "job_id": str(job.id),
                            "status": current_status,
                        }),
                    }
                    return

            await asyncio.sleep(5)

    return EventSourceResponse(event_generator())
