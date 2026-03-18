import pytest
from app.models import ResearchJob, Report, Opportunity


def test_research_job_model_exists():
    job = ResearchJob(topic="Test Topic")
    assert job.topic == "Test Topic"


def test_report_model_exists():
    report = Report(title="Test Report", summary="Summary")
    assert report.title == "Test Report"


def test_opportunity_model_exists():
    opp = Opportunity(title="Test Opp", description="Desc")
    assert opp.title == "Test Opp"
