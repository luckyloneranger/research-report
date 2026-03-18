import pytest
from unittest.mock import MagicMock, patch

from app.services.report_generator import ReportGeneratorService


@pytest.fixture
def service():
    return ReportGeneratorService()


@pytest.mark.asyncio
async def test_generate_report(service):
    raw_text = """# Research Report: AI Trends

## Key Findings
- AI agents are becoming mainstream
- Multi-modal models are improving rapidly

## Detailed Analysis
AI technology is advancing at an unprecedented rate.

## Sources
- Source 1
- Source 2
"""
    with patch.object(service, "_structure_with_llm") as mock_llm:
        mock_llm.return_value = {
            "title": "AI Trends Research Report",
            "summary": "AI agents and multi-modal models are key trends.",
            "sections": [
                {"heading": "Key Findings", "content": "AI agents are becoming mainstream..."},
                {"heading": "Detailed Analysis", "content": "AI technology is advancing..."},
            ],
            "sources": ["Source 1", "Source 2"],
            "highlighted_opportunities": [
                {
                    "title": "AI Agent Platform",
                    "description": "Build tools for AI agent development",
                    "category": "technology trend",
                    "confidence": 0.85,
                    "impact": "high",
                }
            ],
        }
        result = await service.generate_report(raw_text, "AI Trends")

    assert result["title"] == "AI Trends Research Report"
    assert len(result["highlighted_opportunities"]) == 1
