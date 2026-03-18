from google import genai

from app.config import settings


class GeminiResearchService:
    def __init__(self, api_key: str | None = None):
        self.api_key = api_key or settings.gemini_api_key
        self._client = genai.Client(api_key=self.api_key)
        self.agent = settings.gemini_agent

    async def start_research(self, topic: str, context: str | None = None) -> dict:
        prompt = topic
        if context:
            prompt = f"{topic}\n\nAdditional context: {context}"

        interaction = self._client.interactions.create(
            input=prompt,
            agent=self.agent,
            background=True,
        )
        return {
            "interaction_id": interaction.id,
            "status": interaction.status,
        }

    async def poll_status(self, interaction_id: str) -> dict:
        interaction = self._client.interactions.get(interaction_id)
        result = {"status": interaction.status}

        if interaction.status == "completed" and interaction.outputs:
            result["report_text"] = interaction.outputs[-1].text

        return result
