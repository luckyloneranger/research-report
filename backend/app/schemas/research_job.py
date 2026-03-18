from datetime import datetime
from uuid import UUID

from pydantic import BaseModel

from app.models.research_job import ResearchJobStatus


class ResearchJobCreate(BaseModel):
    topic: str
    context: str | None = None


class ResearchJobResponse(BaseModel):
    id: UUID
    topic: str
    context: str | None
    status: ResearchJobStatus
    research_plan: dict | None
    error: str | None
    celery_task_id: str | None = None
    report_id: UUID | None = None
    started_at: datetime | None = None
    completed_at: datetime | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
