import uuid

import pytest

from tests.conftest import TestSession
from app.models.research_job import ResearchJob, ResearchJobStatus
from app.models.report import Report
from app.models.opportunity import Opportunity


async def _create_opportunity(title="Test Opp", description="Desc", report_id=None):
    """Helper to directly create an opportunity in the DB, creating a report if needed."""
    async with TestSession() as session:
        if report_id is None:
            job = ResearchJob(topic="Test topic", status=ResearchJobStatus.completed)
            session.add(job)
            await session.flush()
            report = Report(research_job_id=job.id, title="Test Report")
            session.add(report)
            await session.flush()
            report_id = report.id
        elif isinstance(report_id, str):
            report_id = uuid.UUID(report_id)

        opp = Opportunity(
            report_id=report_id,
            title=title,
            description=description,
        )
        session.add(opp)
        await session.commit()
        await session.refresh(opp)
        return str(opp.id), str(report_id)


@pytest.mark.asyncio
async def test_list_opportunities(client):
    response = await client.get("/api/v1/opportunities/")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


@pytest.mark.asyncio
async def test_list_opportunities_pagination(client):
    """Test pagination with X-Total-Count header."""
    for i in range(3):
        await _create_opportunity(title=f"Opp {i}")

    response = await client.get("/api/v1/opportunities/")
    assert response.status_code == 200
    assert response.headers["X-Total-Count"] == "3"
    assert len(response.json()) == 3

    response = await client.get("/api/v1/opportunities/?limit=2&offset=0")
    assert response.status_code == 200
    assert response.headers["X-Total-Count"] == "3"
    assert len(response.json()) == 2


@pytest.mark.asyncio
async def test_list_opportunities_search(client):
    """Test search by title or description."""
    await _create_opportunity(title="Machine Learning Opp", description="ML stuff")
    await _create_opportunity(title="Blockchain Opp", description="Crypto stuff")

    response = await client.get("/api/v1/opportunities/?search=Machine")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert "Machine" in data[0]["title"]
    assert response.headers["X-Total-Count"] == "1"


@pytest.mark.asyncio
async def test_create_opportunity(client):
    """Test creating a manual opportunity."""
    # First create a report to link to
    _, report_id = await _create_opportunity(title="Seed Opp")

    response = await client.post(
        "/api/v1/opportunities/",
        json={
            "report_id": report_id,
            "title": "New Manual Opp",
            "description": "Created manually",
            "category": "market",
            "confidence": 0.85,
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "New Manual Opp"
    assert data["description"] == "Created manually"
    assert data["category"] == "market"
    assert data["confidence"] == 0.85
    assert data["status"] == "suggested"


@pytest.mark.asyncio
async def test_delete_opportunity(client):
    """Test deleting an opportunity."""
    opp_id, _ = await _create_opportunity(title="Deletable Opp")

    response = await client.delete(f"/api/v1/opportunities/{opp_id}")
    assert response.status_code == 204

    response = await client.get(f"/api/v1/opportunities/{opp_id}")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_delete_opportunity_not_found(client):
    """Test deleting a non-existent opportunity returns 404."""
    fake_id = str(uuid.uuid4())
    response = await client.delete(f"/api/v1/opportunities/{fake_id}")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_bulk_update_opportunities(client):
    """Test bulk update endpoint with proper request body."""
    opp_id_1, report_id = await _create_opportunity(title="Bulk Opp 1")
    opp_id_2, _ = await _create_opportunity(title="Bulk Opp 2", report_id=report_id)

    response = await client.post(
        "/api/v1/opportunities/bulk-update",
        json={
            "opp_ids": [opp_id_1, opp_id_2],
            "status": "accepted",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["updated"] == 2

    # Verify the update
    r1 = await client.get(f"/api/v1/opportunities/{opp_id_1}")
    assert r1.json()["status"] == "accepted"
    r2 = await client.get(f"/api/v1/opportunities/{opp_id_2}")
    assert r2.json()["status"] == "accepted"


@pytest.mark.asyncio
async def test_opportunity_response_includes_deadline_outcome(client):
    """Test that response includes deadline and outcome fields."""
    opp_id, _ = await _create_opportunity(title="Fields Opp")

    response = await client.get(f"/api/v1/opportunities/{opp_id}")
    assert response.status_code == 200
    data = response.json()
    assert "deadline" in data
    assert "outcome" in data
    assert data["deadline"] is None
    assert data["outcome"] is None
