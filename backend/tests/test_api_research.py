import pytest
from unittest.mock import patch, MagicMock
from uuid import UUID as PyUUID


@pytest.fixture
async def _create_research_job(client):
    """Helper fixture that creates a research job and returns the response data."""
    with patch("app.api.v1.research.run_deep_research") as mock_task:
        mock_task.delay.return_value = MagicMock(id="celery-task-id")
        response = await client.post(
            "/api/v1/research/",
            json={"topic": "AI trends 2026"},
        )
    return response.json()


@pytest.mark.asyncio
async def test_create_research_job(client):
    with patch("app.api.v1.research.run_deep_research") as mock_task:
        mock_task.delay.return_value = MagicMock(id="celery-task-id")
        response = await client.post(
            "/api/v1/research/",
            json={"topic": "AI trends 2026"},
        )
    assert response.status_code == 201
    data = response.json()
    assert data["topic"] == "AI trends 2026"
    assert data["status"] == "pending"


@pytest.mark.asyncio
async def test_list_research_jobs(client):
    response = await client.get("/api/v1/research/")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


@pytest.mark.asyncio
async def test_list_research_jobs_pagination(client):
    """Test pagination returns X-Total-Count header and respects limit/offset."""
    # Create a few jobs
    with patch("app.api.v1.research.run_deep_research") as mock_task:
        mock_task.delay.return_value = MagicMock(id="celery-task-id")
        for i in range(3):
            await client.post(
                "/api/v1/research/",
                json={"topic": f"Topic {i}"},
            )

    # Test default pagination
    response = await client.get("/api/v1/research/")
    assert response.status_code == 200
    assert response.headers["X-Total-Count"] == "3"
    assert len(response.json()) == 3

    # Test with limit
    response = await client.get("/api/v1/research/?limit=2&offset=0")
    assert response.status_code == 200
    assert response.headers["X-Total-Count"] == "3"
    assert len(response.json()) == 2

    # Test with offset
    response = await client.get("/api/v1/research/?limit=2&offset=2")
    assert response.status_code == 200
    assert len(response.json()) == 1


@pytest.mark.asyncio
async def test_list_research_jobs_search(client):
    """Test search filters by topic using ILIKE."""
    with patch("app.api.v1.research.run_deep_research") as mock_task:
        mock_task.delay.return_value = MagicMock(id="celery-task-id")
        await client.post("/api/v1/research/", json={"topic": "AI trends 2026"})
        await client.post("/api/v1/research/", json={"topic": "Quantum computing"})

    # Search for "AI"
    response = await client.get("/api/v1/research/?search=AI")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert "AI" in data[0]["topic"]
    assert response.headers["X-Total-Count"] == "1"


@pytest.mark.asyncio
async def test_delete_research_job_completed(client):
    """Test deleting a completed research job."""
    with patch("app.api.v1.research.run_deep_research") as mock_task:
        mock_task.delay.return_value = MagicMock(id="celery-task-id")
        create_resp = await client.post(
            "/api/v1/research/",
            json={"topic": "Delete me"},
        )
    job_id = create_resp.json()["id"]

    # Manually set status to completed via DB
    from tests.conftest import TestSession
    from app.models.research_job import ResearchJob, ResearchJobStatus
    async with TestSession() as session:
        job = await session.get(ResearchJob, PyUUID(job_id))
        job.status = ResearchJobStatus.completed
        await session.commit()

    # Delete it
    response = await client.delete(f"/api/v1/research/{job_id}")
    assert response.status_code == 204

    # Verify it's gone
    response = await client.get(f"/api/v1/research/{job_id}")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_delete_research_job_pending_fails(client):
    """Test deleting a pending research job returns 400."""
    with patch("app.api.v1.research.run_deep_research") as mock_task:
        mock_task.delay.return_value = MagicMock(id="celery-task-id")
        create_resp = await client.post(
            "/api/v1/research/",
            json={"topic": "Do not delete me"},
        )
    job_id = create_resp.json()["id"]

    response = await client.delete(f"/api/v1/research/{job_id}")
    assert response.status_code == 400


@pytest.mark.asyncio
async def test_research_job_response_has_report_id(client):
    """Test that the response includes report_id field."""
    with patch("app.api.v1.research.run_deep_research") as mock_task:
        mock_task.delay.return_value = MagicMock(id="celery-task-id")
        create_resp = await client.post(
            "/api/v1/research/",
            json={"topic": "Has report_id field"},
        )
    data = create_resp.json()
    # report_id should be None since no report is created yet
    assert "report_id" in data
    assert data["report_id"] is None
