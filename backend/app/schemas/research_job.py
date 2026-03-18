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
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ResearchJobPlanApproval(BaseModel):
    approved: bool
    adjustments: str | None = None
