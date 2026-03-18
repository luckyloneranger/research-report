import uuid

import pytest

from tests.conftest import TestSession
from app.models.research_job import ResearchJob, ResearchJobStatus
from app.models.report import Report


async def _create_report(title="Test Report", summary="A summary"):
    """Helper to directly create a report in the DB."""
    async with TestSession() as session:
        job = ResearchJob(topic="Test topic", status=ResearchJobStatus.completed)
        session.add(job)
        await session.flush()

        report = Report(
            research_job_id=job.id,
            title=title,
            summary=summary,
            content={
                "sections": [
                    {"heading": "Introduction", "content": "Intro text"},
                    {"heading": "Analysis", "content": "Analysis text"},
                ],
                "sources": ["https://example.com", "https://example.org"],
            },
        )
        session.add(report)
        await session.commit()
        await session.refresh(report)
        return str(report.id)


@pytest.mark.asyncio
async def test_list_reports(client):
    response = await client.get("/api/v1/reports/")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


@pytest.mark.asyncio
async def test_list_reports_pagination(client):
    """Test pagination with X-Total-Count header."""
    for i in range(3):
        await _create_report(title=f"Report {i}")

    response = await client.get("/api/v1/reports/")
    assert response.status_code == 200
    assert response.headers["X-Total-Count"] == "3"
    assert len(response.json()) == 3

    response = await client.get("/api/v1/reports/?limit=2&offset=0")
    assert response.status_code == 200
    assert response.headers["X-Total-Count"] == "3"
    assert len(response.json()) == 2


@pytest.mark.asyncio
async def test_list_reports_search(client):
    """Test search by title."""
    await _create_report(title="AI Market Analysis")
    await _create_report(title="Quantum Computing Trends")

    response = await client.get("/api/v1/reports/?search=AI")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert "AI" in data[0]["title"]
    assert response.headers["X-Total-Count"] == "1"


@pytest.mark.asyncio
async def test_list_reports_sort(client):
    """Test sorting by title ascending."""
    await _create_report(title="Zebra Report")
    await _create_report(title="Alpha Report")

    response = await client.get("/api/v1/reports/?sort_by=title&sort_order=asc")
    assert response.status_code == 200
    data = response.json()
    assert data[0]["title"] == "Alpha Report"
    assert data[1]["title"] == "Zebra Report"


@pytest.mark.asyncio
async def test_delete_report(client):
    """Test deleting a report."""
    report_id = await _create_report(title="Deletable Report")

    response = await client.delete(f"/api/v1/reports/{report_id}")
    assert response.status_code == 204

    response = await client.get(f"/api/v1/reports/{report_id}")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_delete_report_not_found(client):
    """Test deleting a non-existent report returns 404."""
    fake_id = str(uuid.uuid4())
    response = await client.delete(f"/api/v1/reports/{fake_id}")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_export_report_md(client):
    """Test exporting a report as markdown."""
    report_id = await _create_report(title="Export Test", summary="Test summary")

    response = await client.get(f"/api/v1/reports/{report_id}/export?format=md")
    assert response.status_code == 200
    assert response.headers["content-type"] == "text/markdown; charset=utf-8"
    content = response.text
    assert "# Export Test" in content
    assert "> Test summary" in content
    assert "## Introduction" in content
    assert "## Sources" in content
    assert "- https://example.com" in content


@pytest.mark.asyncio
async def test_export_report_unsupported_format(client):
    """Test exporting with unsupported format returns 400."""
    report_id = await _create_report(title="Bad Format")

    response = await client.get(f"/api/v1/reports/{report_id}/export?format=pdf")
    assert response.status_code == 400


@pytest.mark.asyncio
async def test_report_response_metadata_field(client):
    """Test that the metadata field is serialized correctly."""
    report_id = await _create_report(title="Metadata Test")

    response = await client.get(f"/api/v1/reports/{report_id}")
    assert response.status_code == 200
    data = response.json()
    # metadata field should be present (not metadata_)
    assert "metadata" in data
