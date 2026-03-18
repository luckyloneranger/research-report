from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.models.research_job import ResearchJob, ResearchJobStatus
from app.schemas.research_job import (
    ResearchJobCreate,
    ResearchJobPlanApproval,
    ResearchJobResponse,
)
from app.tasks.research import run_deep_research

router = APIRouter(prefix="/research", tags=["research"])


@router.post("/", response_model=ResearchJobResponse, status_code=201)
async def create_research_job(
    data: ResearchJobCreate,
    db: AsyncSession = Depends(get_db),
):
    job = ResearchJob(topic=data.topic, context=data.context)
    db.add(job)
    await db.commit()
    await db.refresh(job)

    run_deep_research.delay(str(job.id))

    return job


@router.get("/", response_model=list[ResearchJobResponse])
async def list_research_jobs(
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ResearchJob).order_by(ResearchJob.created_at.desc())
    )
    return result.scalars().all()


@router.get("/{job_id}", response_model=ResearchJobResponse)
async def get_research_job(
    job_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    job = await db.get(ResearchJob, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Research job not found")
    return job


@router.post("/{job_id}/approve-plan")
async def approve_research_plan(
    job_id: UUID,
    data: ResearchJobPlanApproval,
    db: AsyncSession = Depends(get_db),
):
    job = await db.get(ResearchJob, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Research job not found")
    if job.status != ResearchJobStatus.plan_review:
        raise HTTPException(status_code=400, detail="Job is not in plan review state")

    if data.approved:
        job.status = ResearchJobStatus.researching
        await db.commit()
        return {"message": "Plan approved, research starting"}
    else:
        return {"message": "Plan adjustments noted"}


@router.post("/{job_id}/retry")
async def retry_research_job(
    job_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    job = await db.get(ResearchJob, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Research job not found")
    if job.status != ResearchJobStatus.failed:
        raise HTTPException(status_code=400, detail="Can only retry failed jobs")

    job.status = ResearchJobStatus.pending
    job.error = None
    await db.commit()

    run_deep_research.delay(str(job.id))
    return {"message": "Research job retried"}
