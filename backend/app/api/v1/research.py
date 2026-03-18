from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response
from redis.asyncio import Redis
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db import get_db
from app.models.research_job import ResearchJob, ResearchJobStatus
from app.redis import get_redis
from app.schemas.research_job import (
    ResearchJobCreate,
    ResearchJobResponse,
)

router = APIRouter(prefix="/research", tags=["research"])

STREAM_NAME = "research_jobs"


@router.post("/", response_model=ResearchJobResponse, status_code=201)
async def create_research_job(
    data: ResearchJobCreate,
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis),
):
    job = ResearchJob(topic=data.topic, context=data.context)
    db.add(job)
    await db.commit()

    # Re-query with selectinload so that report relationship is available
    result = await db.execute(
        select(ResearchJob)
        .options(selectinload(ResearchJob.report))
        .where(ResearchJob.id == job.id)
    )
    job = result.scalars().first()

    await redis.xadd(STREAM_NAME, {"job_id": str(job.id)})

    return job


@router.get("/", response_model=list[ResearchJobResponse])
async def list_research_jobs(
    limit: int = 50,
    offset: int = 0,
    search: str | None = None,
    response: Response = None,
    db: AsyncSession = Depends(get_db),
):
    # Count query
    count_q = select(func.count()).select_from(ResearchJob)
    if search:
        count_q = count_q.where(ResearchJob.topic.ilike(f"%{search}%"))
    count_result = await db.execute(count_q)
    total = count_result.scalar()

    # Data query with eager loading, pagination
    query = (
        select(ResearchJob)
        .options(selectinload(ResearchJob.report))
        .order_by(ResearchJob.created_at.desc())
    )
    if search:
        query = query.where(ResearchJob.topic.ilike(f"%{search}%"))
    query = query.limit(limit).offset(offset)

    result = await db.execute(query)

    response.headers["X-Total-Count"] = str(total)
    return result.scalars().all()


@router.get("/{job_id}", response_model=ResearchJobResponse)
async def get_research_job(
    job_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ResearchJob)
        .options(selectinload(ResearchJob.report))
        .where(ResearchJob.id == job_id)
    )
    job = result.scalars().first()
    if not job:
        raise HTTPException(status_code=404, detail="Research job not found")
    return job


@router.delete("/{job_id}", status_code=204)
async def delete_research_job(
    job_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    job = await db.get(ResearchJob, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Research job not found")
    if job.status not in (ResearchJobStatus.completed, ResearchJobStatus.failed):
        raise HTTPException(
            status_code=400,
            detail="Can only delete completed or failed jobs",
        )
    await db.delete(job)
    await db.commit()


@router.post("/{job_id}/retry")
async def retry_research_job(
    job_id: UUID,
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis),
):
    job = await db.get(ResearchJob, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Research job not found")
    if job.status != ResearchJobStatus.failed:
        raise HTTPException(status_code=400, detail="Can only retry failed jobs")

    job.status = ResearchJobStatus.pending
    job.error = None
    await db.commit()

    await redis.xadd(STREAM_NAME, {"job_id": str(job.id)})
    return {"message": "Research job retried"}
