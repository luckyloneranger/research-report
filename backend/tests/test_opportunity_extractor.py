from app.services.opportunity_extractor import OpportunityExtractorService


def test_extract_opportunities():
    report_data = {
        "highlighted_opportunities": [
            {
                "title": "AI Agent Platform",
                "description": "Build tools for AI agent development",
                "category": "technology trend",
                "confidence": 0.85,
                "impact": "high",
            },
            {
                "title": "Data Pipeline SaaS",
                "description": "Opportunity in data engineering tooling",
                "category": "market gap",
                "confidence": 0.7,
                "impact": "medium",
            },
        ]
    }
    service = OpportunityExtractorService()
    opps = service.extract(report_data)
    assert len(opps) == 2
    assert opps[0]["title"] == "AI Agent Platform"
    assert opps[0]["confidence"] == 0.85
