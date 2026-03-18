import pytest
from unittest.mock import patch, MagicMock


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
