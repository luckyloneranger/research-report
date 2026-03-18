from datetime import datetime
from uuid import UUID

from pydantic import BaseModel

from app.models.opportunity import OpportunityImpact, OpportunityStatus


class OpportunityCreate(BaseModel):
    report_id: UUID
    title: str
    description: str
    category: str | None = None
    confidence: float | None = None
    impact: OpportunityImpact | None = None
    tags: list[str] | None = None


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
    deadline: datetime | None = None
    outcome: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class OpportunityUpdate(BaseModel):
    status: OpportunityStatus | None = None
    tags: list[str] | None = None
    notes: str | None = None
    impact: OpportunityImpact | None = None
    deadline: datetime | None = None
    outcome: str | None = None


class BulkUpdateRequest(BaseModel):
    opp_ids: list[UUID]
    status: OpportunityStatus | None = None
    impact: OpportunityImpact | None = None
    tags: list[str] | None = None
