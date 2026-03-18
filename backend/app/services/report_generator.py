import json
import re

from google import genai
from google.genai import types

from app.config import settings
from app.schemas.llm_output import LLMReportOutput

REPORT_PROMPT = """You are a research analyst. Given the following raw research text, produce a structured JSON report.

The JSON must have this exact structure:
{{
  "title": "Report title",
  "summary": "2-3 sentence executive summary",
  "sections": [
    {{"heading": "Section Name", "content": "Section content..."}}
  ],
  "sources": ["source1", "source2"],
  "highlighted_opportunities": [
    {{
      "title": "Opportunity title",
      "description": "Why this is an opportunity",
      "category": "market gap | technology trend | competitive advantage | emerging market | cost reduction | partnership",
      "confidence": 0.0 to 1.0,
      "impact": "low | medium | high"
    }}
  ]
}}

Topic: {topic}

Raw Research:
{raw_text}

Respond with ONLY valid JSON, no markdown fencing.
"""


class ReportGeneratorService:
    def __init__(self, api_key: str | None = None):
        self.api_key = api_key or settings.gemini_api_key
        self._client = genai.Client(api_key=self.api_key)

    def generate_report(self, raw_text: str, topic: str) -> dict:
        return self._structure_with_llm(raw_text, topic)

    def _structure_with_llm(self, raw_text: str, topic: str) -> dict:
        prompt = REPORT_PROMPT.format(topic=topic, raw_text=raw_text)
        response = self._client.models.generate_content(
            model=settings.report_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            ),
        )
        parsed = self._parse_json(response.text)
        validated = LLMReportOutput(**parsed)
        return validated.model_dump()

    @staticmethod
    def _parse_json(text: str) -> dict:
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            # Fix invalid escape sequences from LLM output
            fixed = re.sub(r'(?<!\\)\\(?!["\\/bfnrtu])', r'\\\\', text)
            return json.loads(fixed)
