from unittest.mock import MagicMock, patch

from app.services.gemini import GeminiResearchService


def test_service_init():
    service = GeminiResearchService(api_key="test-key")
    assert service.api_key == "test-key"


def test_start_research():
    service = GeminiResearchService(api_key="test-key")
    mock_interaction = MagicMock()
    mock_interaction.id = "interaction-123"
    mock_interaction.status = "processing"

    with patch.object(service, "_client") as mock_client:
        mock_client.interactions.create.return_value = mock_interaction
        result = service.start_research("AI trends in 2026")

    assert result["interaction_id"] == "interaction-123"
    assert result["status"] == "processing"


def test_poll_status():
    service = GeminiResearchService(api_key="test-key")
    mock_interaction = MagicMock()
    mock_interaction.status = "completed"
    mock_interaction.outputs = [MagicMock(text="# Research Report\n\nFindings...")]

    with patch.object(service, "_client") as mock_client:
        mock_client.interactions.get.return_value = mock_interaction
        result = service.poll_status("interaction-123")

    assert result["status"] == "completed"
    assert "Findings" in result["report_text"]
