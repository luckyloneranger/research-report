from uuid import uuid4
from app.schemas import (
    ResearchJobCreate,
    ResearchJobResponse,
    ReportResponse,
    OpportunityResponse,
    OpportunityUpdate,
)


def test_research_job_create():
    data = ResearchJobCreate(topic="AI trends 2026")
    assert data.topic == "AI trends 2026"
    assert data.context is None


def test_opportunity_update():
    data = OpportunityUpdate(status="accepted", notes="Promising")
    assert data.status == "accepted"
