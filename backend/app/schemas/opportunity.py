from datetime import datetime
from uuid import UUID

from pydantic import BaseModel

from app.models.opportunity import OpportunityImpact, OpportunityStatus


class OpportunityResponse(BaseModel):
    id: UUID
    report_id: UUID
    title: str
    description: str
    category: str | None
    confidence: float | None
    impact: OpportunityImpact | None
    tags: list[str] | None
    status: OpportunityStatus
    notes: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class OpportunityUpdate(BaseModel):
    status: OpportunityStatus | None = None
    tags: list[str] | None = None
    notes: str | None = None
    impact: OpportunityImpact | None = None
