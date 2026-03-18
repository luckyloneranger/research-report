from pydantic import BaseModel


class LLMSection(BaseModel):
    heading: str
    content: str


class LLMOpportunity(BaseModel):
    title: str
    description: str
    category: str | None = None
    confidence: float | None = None
    impact: str | None = None


class LLMReportOutput(BaseModel):
    title: str
    summary: str | None = None
    sections: list[LLMSection] = []
    sources: list[str] = []
    highlighted_opportunities: list[LLMOpportunity] = []
