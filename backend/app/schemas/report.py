from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.report import ReportStatus


class ReportResponse(BaseModel):
    id: UUID
    research_job_id: UUID
    title: str
    summary: str | None
    content: dict | None
    metadata: dict | None = Field(default=None, validation_alias="metadata_")
    status: ReportStatus
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ReportUpdate(BaseModel):
    title: str | None = None
    summary: str | None = None
    content: dict | None = None
    status: ReportStatus | None = None
