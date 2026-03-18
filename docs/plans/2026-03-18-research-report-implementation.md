# Research Report System — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build an agentic research system that uses Gemini's deep research API to generate structured reports with AI-highlighted opportunities, served via a decoupled FastAPI backend and React frontend.

**Architecture:** Monolithic FastAPI backend with Celery workers for async Gemini research jobs, PostgreSQL for persistence, Redis for task queue/caching, SSE for real-time updates. React SPA frontend is fully decoupled and communicates via versioned REST API.

**Tech Stack:** Python 3.12, FastAPI, SQLAlchemy 2.0 (async), Alembic, Celery, Redis, PostgreSQL, google-genai SDK | React 18, TypeScript, Vite, Tailwind CSS, TanStack Query, React Router, Recharts

---

### Task 1: Backend Project Scaffolding

**Files:**
- Create: `backend/pyproject.toml`
- Create: `backend/app/__init__.py`
- Create: `backend/app/main.py`
- Create: `backend/app/config.py`
- Create: `backend/app/db.py`
- Create: `backend/app/models/__init__.py`
- Create: `backend/app/schemas/__init__.py`
- Create: `backend/app/api/__init__.py`
- Create: `backend/app/api/v1/__init__.py`
- Create: `backend/app/api/router.py`
- Create: `backend/app/services/__init__.py`
- Create: `backend/app/tasks/__init__.py`
- Create: `backend/tests/__init__.py`
- Create: `backend/tests/conftest.py`

**Step 1: Create `pyproject.toml` with dependencies**

```toml
[project]
name = "research-report-backend"
version = "0.1.0"
requires-python = ">=3.12"
dependencies = [
    "fastapi>=0.115.0",
    "uvicorn[standard]>=0.30.0",
    "sqlalchemy[asyncio]>=2.0.0",
    "asyncpg>=0.30.0",
    "alembic>=1.14.0",
    "pydantic>=2.0.0",
    "pydantic-settings>=2.0.0",
    "celery[redis]>=5.4.0",
    "redis>=5.0.0",
    "google-genai>=1.0.0",
    "sse-starlette>=2.0.0",
    "httpx>=0.27.0",
]

[project.optional-dependencies]
dev = [
    "pytest>=8.0.0",
    "pytest-asyncio>=0.24.0",
    "httpx>=0.27.0",
    "factory-boy>=3.3.0",
    "pytest-cov>=5.0.0",
]
```

**Step 2: Create `backend/app/config.py`**

```python
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/research_report"
    redis_url: str = "redis://localhost:6379/0"
    gemini_api_key: str = ""
    gemini_agent: str = "deep-research-pro-preview-12-2025"
    cors_origins: list[str] = ["http://localhost:5173"]

    model_config = {"env_file": ".env", "env_prefix": "RR_"}


settings = Settings()
```

**Step 3: Create `backend/app/db.py`**

```python
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.config import settings

engine = create_async_engine(settings.database_url)
async_session = async_sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_db():
    async with async_session() as session:
        yield session
```

**Step 4: Create `backend/app/main.py`**

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.config import settings

app = FastAPI(title="Research Report API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api/v1")


@app.get("/health")
async def health():
    return {"status": "ok"}
```

**Step 5: Create `backend/app/api/router.py`**

```python
from fastapi import APIRouter

api_router = APIRouter()
```

**Step 6: Create empty `__init__.py` files for all packages**

All `__init__.py` files are empty.

**Step 7: Create `backend/tests/conftest.py`**

```python
import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app


@pytest.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as ac:
        yield ac
```

**Step 8: Write smoke test**

Create `backend/tests/test_health.py`:

```python
import pytest


@pytest.mark.asyncio
async def test_health(client):
    response = await client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
```

**Step 9: Run test**

```bash
cd backend && pip install -e ".[dev]" && pytest tests/test_health.py -v
```

Expected: PASS

**Step 10: Commit**

```bash
git init && git add -A && git commit -m "feat: backend project scaffolding with FastAPI, config, and health check"
```

---

### Task 2: Docker Compose for Backend Infrastructure

**Files:**
- Create: `backend/docker-compose.yml`
- Create: `backend/Dockerfile`
- Create: `backend/.env.example`

**Step 1: Create `backend/docker-compose.yml`**

```yaml
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: research_report
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  api:
    build: .
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
    ports:
      - "8000:8000"
    env_file: .env
    depends_on:
      - db
      - redis
    volumes:
      - .:/app

  celery-worker:
    build: .
    command: celery -A app.tasks worker --loglevel=info
    env_file: .env
    depends_on:
      - db
      - redis
    volumes:
      - .:/app

volumes:
  pgdata:
```

**Step 2: Create `backend/Dockerfile`**

```dockerfile
FROM python:3.12-slim

WORKDIR /app

COPY pyproject.toml .
RUN pip install --no-cache-dir -e .

COPY . .

EXPOSE 8000
```

**Step 3: Create `backend/.env.example`**

```env
RR_DATABASE_URL=postgresql+asyncpg://postgres:postgres@db:5432/research_report
RR_REDIS_URL=redis://redis:6379/0
RR_GEMINI_API_KEY=your-api-key-here
RR_CORS_ORIGINS=["http://localhost:5173"]
```

**Step 4: Commit**

```bash
git add -A && git commit -m "infra: add Docker Compose with Postgres, Redis, API, and Celery worker"
```

---

### Task 3: Database Models

**Files:**
- Create: `backend/app/models/research_job.py`
- Create: `backend/app/models/report.py`
- Create: `backend/app/models/opportunity.py`
- Modify: `backend/app/models/__init__.py`
- Create: `backend/tests/test_models.py`

**Step 1: Write failing test for models**

Create `backend/tests/test_models.py`:

```python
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
```

**Step 2: Run test to verify it fails**

```bash
cd backend && pytest tests/test_models.py -v
```

Expected: FAIL — `ImportError: cannot import name 'ResearchJob'`

**Step 3: Create `backend/app/models/research_job.py`**

```python
import enum
import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, Text, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class ResearchJobStatus(str, enum.Enum):
    pending = "pending"
    plan_review = "plan_review"
    researching = "researching"
    generating = "generating"
    reviewing = "reviewing"
    completed = "completed"
    failed = "failed"


class ResearchJob(Base):
    __tablename__ = "research_jobs"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    topic: Mapped[str] = mapped_column(Text, nullable=False)
    context: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[ResearchJobStatus] = mapped_column(
        Enum(ResearchJobStatus), default=ResearchJobStatus.pending
    )
    gemini_interaction_id: Mapped[str | None] = mapped_column(Text, nullable=True)
    research_plan: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    raw_research: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    report: Mapped["Report"] = relationship(back_populates="research_job")
```

**Step 4: Create `backend/app/models/report.py`**

```python
import enum
import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Text, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class ReportStatus(str, enum.Enum):
    draft = "draft"
    reviewed = "reviewed"
    archived = "archived"


class Report(Base):
    __tablename__ = "reports"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    research_job_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("research_jobs.id"), nullable=False
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    content: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    metadata_: Mapped[dict | None] = mapped_column("metadata", JSONB, nullable=True)
    status: Mapped[ReportStatus] = mapped_column(
        Enum(ReportStatus), default=ReportStatus.draft
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    research_job: Mapped["ResearchJob"] = relationship(back_populates="report")
    opportunities: Mapped[list["Opportunity"]] = relationship(back_populates="report")
```

**Step 5: Create `backend/app/models/opportunity.py`**

```python
import enum
import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, Float, ForeignKey, Text, func
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class OpportunityImpact(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"


class OpportunityStatus(str, enum.Enum):
    suggested = "suggested"
    accepted = "accepted"
    dismissed = "dismissed"
    in_progress = "in_progress"
    acted_on = "acted_on"


class Opportunity(Base):
    __tablename__ = "opportunities"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    report_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("reports.id"), nullable=False
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str | None] = mapped_column(Text, nullable=True)
    confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    impact: Mapped[OpportunityImpact | None] = mapped_column(
        Enum(OpportunityImpact), nullable=True
    )
    tags: Mapped[list[str] | None] = mapped_column(ARRAY(Text), nullable=True)
    status: Mapped[OpportunityStatus] = mapped_column(
        Enum(OpportunityStatus), default=OpportunityStatus.suggested
    )
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    report: Mapped["Report"] = relationship(back_populates="opportunities")
```

**Step 6: Update `backend/app/models/__init__.py`**

```python
from app.models.research_job import ResearchJob, ResearchJobStatus
from app.models.report import Report, ReportStatus
from app.models.opportunity import Opportunity, OpportunityImpact, OpportunityStatus

__all__ = [
    "ResearchJob", "ResearchJobStatus",
    "Report", "ReportStatus",
    "Opportunity", "OpportunityImpact", "OpportunityStatus",
]
```

**Step 7: Run tests**

```bash
cd backend && pytest tests/test_models.py -v
```

Expected: PASS

**Step 8: Commit**

```bash
git add -A && git commit -m "feat: add SQLAlchemy models for ResearchJob, Report, and Opportunity"
```

---

### Task 4: Alembic Migrations Setup

**Files:**
- Create: `backend/alembic.ini`
- Create: `backend/alembic/env.py`
- Create: `backend/alembic/script.py.mako`
- Create: `backend/alembic/versions/` (directory)

**Step 1: Initialize Alembic**

```bash
cd backend && alembic init alembic
```

**Step 2: Edit `backend/alembic/env.py` to use async engine and import models**

Replace the generated `env.py` with:

```python
import asyncio
from logging.config import fileConfig

from alembic import context
from sqlalchemy.ext.asyncio import create_async_engine

from app.config import settings
from app.db import Base
from app.models import ResearchJob, Report, Opportunity  # noqa: F401

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def run_migrations_offline():
    context.configure(
        url=settings.database_url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection):
    context.configure(connection=connection, target_metadata=target_metadata)
    with context.begin_transaction():
        context.run_migrations()


async def run_migrations_online():
    connectable = create_async_engine(settings.database_url)
    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)
    await connectable.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    asyncio.run(run_migrations_online())
```

**Step 3: Generate initial migration**

```bash
cd backend && alembic revision --autogenerate -m "initial tables"
```

**Step 4: Run migration (requires running Postgres)**

```bash
cd backend && docker compose up db -d && sleep 3 && alembic upgrade head
```

**Step 5: Commit**

```bash
git add -A && git commit -m "feat: Alembic setup with initial migration for all tables"
```

---

### Task 5: Pydantic Schemas

**Files:**
- Create: `backend/app/schemas/research_job.py`
- Create: `backend/app/schemas/report.py`
- Create: `backend/app/schemas/opportunity.py`
- Modify: `backend/app/schemas/__init__.py`
- Create: `backend/tests/test_schemas.py`

**Step 1: Write failing test**

Create `backend/tests/test_schemas.py`:

```python
from uuid import uuid4
from app.schemas import (
    ResearchJobCreate,
    ResearchJobResponse,
    ReportResponse,
    OpportunityResponse,
    OpportunityUpdate,
)


def test_research_job_create():
    data = ResearchJobCreate(topic="AI trends 2026")
    assert data.topic == "AI trends 2026"
    assert data.context is None


def test_opportunity_update():
    data = OpportunityUpdate(status="accepted", notes="Promising")
    assert data.status == "accepted"
```

**Step 2: Run test to verify it fails**

```bash
cd backend && pytest tests/test_schemas.py -v
```

Expected: FAIL

**Step 3: Create `backend/app/schemas/research_job.py`**

```python
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel

from app.models.research_job import ResearchJobStatus


class ResearchJobCreate(BaseModel):
    topic: str
    context: str | None = None


class ResearchJobResponse(BaseModel):
    id: UUID
    topic: str
    context: str | None
    status: ResearchJobStatus
    research_plan: dict | None
    error: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ResearchJobPlanApproval(BaseModel):
    approved: bool
    adjustments: str | None = None
```

**Step 4: Create `backend/app/schemas/report.py`**

```python
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel

from app.models.report import ReportStatus


class ReportResponse(BaseModel):
    id: UUID
    research_job_id: UUID
    title: str
    summary: str | None
    content: dict | None
    metadata_: dict | None = None
    status: ReportStatus
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ReportUpdate(BaseModel):
    title: str | None = None
    summary: str | None = None
    content: dict | None = None
    status: ReportStatus | None = None
```

**Step 5: Create `backend/app/schemas/opportunity.py`**

```python
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel

from app.models.opportunity import OpportunityImpact, OpportunityStatus


class OpportunityResponse(BaseModel):
    id: UUID
    report_id: UUID
    title: str
    description: str
    category: str | None
    confidence: float | None
    impact: OpportunityImpact | None
    tags: list[str] | None
    status: OpportunityStatus
    notes: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class OpportunityUpdate(BaseModel):
    status: OpportunityStatus | None = None
    tags: list[str] | None = None
    notes: str | None = None
    impact: OpportunityImpact | None = None
```

**Step 6: Update `backend/app/schemas/__init__.py`**

```python
from app.schemas.research_job import (
    ResearchJobCreate,
    ResearchJobResponse,
    ResearchJobPlanApproval,
)
from app.schemas.report import ReportResponse, ReportUpdate
from app.schemas.opportunity import OpportunityResponse, OpportunityUpdate

__all__ = [
    "ResearchJobCreate", "ResearchJobResponse", "ResearchJobPlanApproval",
    "ReportResponse", "ReportUpdate",
    "OpportunityResponse", "OpportunityUpdate",
]
```

**Step 7: Run tests**

```bash
cd backend && pytest tests/test_schemas.py -v
```

Expected: PASS

**Step 8: Commit**

```bash
git add -A && git commit -m "feat: add Pydantic schemas for API request/response validation"
```

---

### Task 6: Gemini Deep Research Service

**Files:**
- Create: `backend/app/services/gemini.py`
- Create: `backend/tests/test_gemini_service.py`

**Step 1: Write failing test**

Create `backend/tests/test_gemini_service.py`:

```python
import pytest
from unittest.mock import AsyncMock, MagicMock, patch

from app.services.gemini import GeminiResearchService


@pytest.fixture
def service():
    return GeminiResearchService(api_key="test-key")


def test_service_init(service):
    assert service.api_key == "test-key"


@pytest.mark.asyncio
async def test_start_research(service):
    mock_interaction = MagicMock()
    mock_interaction.id = "interaction-123"
    mock_interaction.status = "processing"

    with patch.object(service, "_client") as mock_client:
        mock_client.interactions.create.return_value = mock_interaction
        result = await service.start_research("AI trends in 2026")

    assert result["interaction_id"] == "interaction-123"
    assert result["status"] == "processing"


@pytest.mark.asyncio
async def test_poll_status(service):
    mock_interaction = MagicMock()
    mock_interaction.status = "completed"
    mock_interaction.outputs = [MagicMock(text="# Research Report\n\nFindings...")]

    with patch.object(service, "_client") as mock_client:
        mock_client.interactions.get.return_value = mock_interaction
        result = await service.poll_status("interaction-123")

    assert result["status"] == "completed"
    assert "Findings" in result["report_text"]
```

**Step 2: Run test to verify it fails**

```bash
cd backend && pytest tests/test_gemini_service.py -v
```

Expected: FAIL

**Step 3: Create `backend/app/services/gemini.py`**

```python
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
```

**Step 4: Run tests**

```bash
cd backend && pytest tests/test_gemini_service.py -v
```

Expected: PASS

**Step 5: Commit**

```bash
git add -A && git commit -m "feat: Gemini deep research service with start/poll methods"
```

---

### Task 7: Report Generator Service

**Files:**
- Create: `backend/app/services/report_generator.py`
- Create: `backend/tests/test_report_generator.py`

**Step 1: Write failing test**

Create `backend/tests/test_report_generator.py`:

```python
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
```

**Step 2: Run test to verify it fails**

```bash
cd backend && pytest tests/test_report_generator.py -v
```

Expected: FAIL

**Step 3: Create `backend/app/services/report_generator.py`**

```python
import json

from google import genai
from google.genai import types

from app.config import settings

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

    async def generate_report(self, raw_text: str, topic: str) -> dict:
        return await self._structure_with_llm(raw_text, topic)

    async def _structure_with_llm(self, raw_text: str, topic: str) -> dict:
        prompt = REPORT_PROMPT.format(topic=topic, raw_text=raw_text)
        response = self._client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            ),
        )
        return json.loads(response.text)
```

**Step 4: Run tests**

```bash
cd backend && pytest tests/test_report_generator.py -v
```

Expected: PASS

**Step 5: Commit**

```bash
git add -A && git commit -m "feat: report generator service with LLM-based structuring and opportunity highlighting"
```

---

### Task 8: Opportunity Extractor Service

**Files:**
- Create: `backend/app/services/opportunity_extractor.py`
- Create: `backend/tests/test_opportunity_extractor.py`

**Step 1: Write failing test**

Create `backend/tests/test_opportunity_extractor.py`:

```python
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
```

**Step 2: Run test to verify it fails**

```bash
cd backend && pytest tests/test_opportunity_extractor.py -v
```

Expected: FAIL

**Step 3: Create `backend/app/services/opportunity_extractor.py`**

```python
class OpportunityExtractorService:
    def extract(self, report_data: dict) -> list[dict]:
        return report_data.get("highlighted_opportunities", [])
```

**Step 4: Run tests**

```bash
cd backend && pytest tests/test_opportunity_extractor.py -v
```

Expected: PASS

**Step 5: Commit**

```bash
git add -A && git commit -m "feat: opportunity extractor service"
```

---

### Task 9: Celery Setup and Research Task

**Files:**
- Create: `backend/app/celery_app.py`
- Create: `backend/app/tasks/research.py`
- Modify: `backend/app/tasks/__init__.py`

**Step 1: Create `backend/app/celery_app.py`**

```python
from celery import Celery

from app.config import settings

celery_app = Celery(
    "research_report",
    broker=settings.redis_url,
    backend=settings.redis_url,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
)

celery_app.autodiscover_tasks(["app.tasks"])
```

**Step 2: Create `backend/app/tasks/research.py`**

```python
import time

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.celery_app import celery_app
from app.config import settings
from app.models.research_job import ResearchJob, ResearchJobStatus
from app.models.report import Report
from app.models.opportunity import Opportunity
from app.services.gemini import GeminiResearchService
from app.services.report_generator import ReportGeneratorService
from app.services.opportunity_extractor import OpportunityExtractorService

# Sync engine for Celery (Celery doesn't support asyncio natively)
sync_db_url = settings.database_url.replace("+asyncpg", "+psycopg2")
sync_engine = create_engine(sync_db_url)

gemini_service = GeminiResearchService()
report_generator = ReportGeneratorService()
opportunity_extractor = OpportunityExtractorService()


@celery_app.task(bind=True, max_retries=3)
def run_deep_research(self, job_id: str):
    with Session(sync_engine) as session:
        job = session.get(ResearchJob, job_id)
        if not job:
            return {"error": "Job not found"}

        try:
            # Step 1: Start Gemini research
            job.status = ResearchJobStatus.researching
            session.commit()

            import asyncio
            loop = asyncio.new_event_loop()
            result = loop.run_until_complete(
                gemini_service.start_research(job.topic, job.context)
            )
            job.gemini_interaction_id = result["interaction_id"]
            session.commit()

            # Step 2: Poll until complete
            while True:
                poll = loop.run_until_complete(
                    gemini_service.poll_status(result["interaction_id"])
                )
                if poll["status"] == "completed":
                    job.raw_research = {"text": poll["report_text"]}
                    session.commit()
                    break
                elif poll["status"] in ("failed", "cancelled"):
                    job.status = ResearchJobStatus.failed
                    job.error = f"Gemini research {poll['status']}"
                    session.commit()
                    return {"error": job.error}
                time.sleep(10)

            # Step 3: Generate structured report
            job.status = ResearchJobStatus.generating
            session.commit()

            report_data = loop.run_until_complete(
                report_generator.generate_report(poll["report_text"], job.topic)
            )
            loop.close()

            report = Report(
                research_job_id=job.id,
                title=report_data["title"],
                summary=report_data.get("summary"),
                content={
                    "sections": report_data.get("sections", []),
                    "sources": report_data.get("sources", []),
                },
                metadata_={
                    "source_count": len(report_data.get("sources", [])),
                },
            )
            session.add(report)
            session.flush()

            # Step 4: Extract opportunities
            opps = opportunity_extractor.extract(report_data)
            for opp_data in opps:
                opp = Opportunity(
                    report_id=report.id,
                    title=opp_data["title"],
                    description=opp_data["description"],
                    category=opp_data.get("category"),
                    confidence=opp_data.get("confidence"),
                    impact=opp_data.get("impact"),
                )
                session.add(opp)

            job.status = ResearchJobStatus.reviewing
            session.commit()

            return {"job_id": str(job.id), "report_id": str(report.id)}

        except Exception as exc:
            job.status = ResearchJobStatus.failed
            job.error = str(exc)
            session.commit()
            raise self.retry(exc=exc, countdown=60)
```

**Step 3: Update `backend/app/tasks/__init__.py`**

```python
from app.tasks.research import run_deep_research

__all__ = ["run_deep_research"]
```

**Step 4: Commit**

```bash
git add -A && git commit -m "feat: Celery setup with deep research pipeline task"
```

---

### Task 10: Research API Endpoints

**Files:**
- Create: `backend/app/api/v1/research.py`
- Modify: `backend/app/api/router.py`
- Create: `backend/tests/test_api_research.py`

**Step 1: Write failing test**

Create `backend/tests/test_api_research.py`:

```python
import pytest
from unittest.mock import patch, MagicMock
from uuid import uuid4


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
```

**Step 2: Run test to verify it fails**

```bash
cd backend && pytest tests/test_api_research.py -v
```

Expected: FAIL

**Step 3: Create `backend/app/api/v1/research.py`**

```python
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.models.research_job import ResearchJob, ResearchJobStatus
from app.schemas.research_job import (
    ResearchJobCreate,
    ResearchJobPlanApproval,
    ResearchJobResponse,
)
from app.tasks.research import run_deep_research

router = APIRouter(prefix="/research", tags=["research"])


@router.post("/", response_model=ResearchJobResponse, status_code=201)
async def create_research_job(
    data: ResearchJobCreate,
    db: AsyncSession = Depends(get_db),
):
    job = ResearchJob(topic=data.topic, context=data.context)
    db.add(job)
    await db.commit()
    await db.refresh(job)

    run_deep_research.delay(str(job.id))

    return job


@router.get("/", response_model=list[ResearchJobResponse])
async def list_research_jobs(
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ResearchJob).order_by(ResearchJob.created_at.desc())
    )
    return result.scalars().all()


@router.get("/{job_id}", response_model=ResearchJobResponse)
async def get_research_job(
    job_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    job = await db.get(ResearchJob, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Research job not found")
    return job


@router.post("/{job_id}/approve-plan")
async def approve_research_plan(
    job_id: UUID,
    data: ResearchJobPlanApproval,
    db: AsyncSession = Depends(get_db),
):
    job = await db.get(ResearchJob, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Research job not found")
    if job.status != ResearchJobStatus.plan_review:
        raise HTTPException(status_code=400, detail="Job is not in plan review state")

    if data.approved:
        job.status = ResearchJobStatus.researching
        await db.commit()
        return {"message": "Plan approved, research starting"}
    else:
        return {"message": "Plan adjustments noted"}


@router.post("/{job_id}/retry")
async def retry_research_job(
    job_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    job = await db.get(ResearchJob, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Research job not found")
    if job.status != ResearchJobStatus.failed:
        raise HTTPException(status_code=400, detail="Can only retry failed jobs")

    job.status = ResearchJobStatus.pending
    job.error = None
    await db.commit()

    run_deep_research.delay(str(job.id))
    return {"message": "Research job retried"}
```

**Step 4: Update `backend/app/api/router.py`**

```python
from fastapi import APIRouter

from app.api.v1.research import router as research_router

api_router = APIRouter()
api_router.include_router(research_router)
```

**Step 5: Run tests**

Note: These tests require a database override in conftest. Update `backend/tests/conftest.py`:

```python
import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

from app.db import Base, get_db
from app.main import app

# In-memory SQLite for tests
test_engine = create_async_engine(
    "sqlite+aiosqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestSession = async_sessionmaker(test_engine, expire_on_commit=False)


async def override_get_db():
    async with TestSession() as session:
        yield session


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
async def setup_db():
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as ac:
        yield ac
```

Add `aiosqlite` to dev dependencies in `pyproject.toml`:

```toml
[project.optional-dependencies]
dev = [
    "pytest>=8.0.0",
    "pytest-asyncio>=0.24.0",
    "httpx>=0.27.0",
    "factory-boy>=3.3.0",
    "pytest-cov>=5.0.0",
    "aiosqlite>=0.20.0",
]
```

```bash
cd backend && pip install -e ".[dev]" && pytest tests/test_api_research.py -v
```

Expected: PASS

**Step 6: Commit**

```bash
git add -A && git commit -m "feat: research API endpoints with CRUD and retry"
```

---

### Task 11: Reports API Endpoints

**Files:**
- Create: `backend/app/api/v1/reports.py`
- Modify: `backend/app/api/router.py`
- Create: `backend/tests/test_api_reports.py`

**Step 1: Write failing test**

Create `backend/tests/test_api_reports.py`:

```python
import pytest


@pytest.mark.asyncio
async def test_list_reports(client):
    response = await client.get("/api/v1/reports/")
    assert response.status_code == 200
    assert isinstance(response.json(), list)
```

**Step 2: Run test to verify it fails**

```bash
cd backend && pytest tests/test_api_reports.py -v
```

Expected: FAIL

**Step 3: Create `backend/app/api/v1/reports.py`**

```python
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db import get_db
from app.models.report import Report
from app.schemas.report import ReportResponse, ReportUpdate

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/", response_model=list[ReportResponse])
async def list_reports(
    status: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    query = select(Report).order_by(Report.created_at.desc())
    if status:
        query = query.where(Report.status == status)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/{report_id}", response_model=ReportResponse)
async def get_report(
    report_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    report = await db.get(Report, report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report


@router.patch("/{report_id}", response_model=ReportResponse)
async def update_report(
    report_id: UUID,
    data: ReportUpdate,
    db: AsyncSession = Depends(get_db),
):
    report = await db.get(Report, report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(report, field, value)

    await db.commit()
    await db.refresh(report)
    return report
```

**Step 4: Add to router in `backend/app/api/router.py`**

```python
from fastapi import APIRouter

from app.api.v1.research import router as research_router
from app.api.v1.reports import router as reports_router

api_router = APIRouter()
api_router.include_router(research_router)
api_router.include_router(reports_router)
```

**Step 5: Run tests**

```bash
cd backend && pytest tests/test_api_reports.py -v
```

Expected: PASS

**Step 6: Commit**

```bash
git add -A && git commit -m "feat: reports API endpoints with list, get, and update"
```

---

### Task 12: Opportunities API Endpoints

**Files:**
- Create: `backend/app/api/v1/opportunities.py`
- Modify: `backend/app/api/router.py`
- Create: `backend/tests/test_api_opportunities.py`

**Step 1: Write failing test**

Create `backend/tests/test_api_opportunities.py`:

```python
import pytest


@pytest.mark.asyncio
async def test_list_opportunities(client):
    response = await client.get("/api/v1/opportunities/")
    assert response.status_code == 200
    assert isinstance(response.json(), list)
```

**Step 2: Run test to verify it fails**

```bash
cd backend && pytest tests/test_api_opportunities.py -v
```

Expected: FAIL

**Step 3: Create `backend/app/api/v1/opportunities.py`**

```python
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.models.opportunity import Opportunity, OpportunityStatus
from app.schemas.opportunity import OpportunityResponse, OpportunityUpdate

router = APIRouter(prefix="/opportunities", tags=["opportunities"])


@router.get("/", response_model=list[OpportunityResponse])
async def list_opportunities(
    status: str | None = None,
    category: str | None = None,
    impact: str | None = None,
    report_id: UUID | None = None,
    db: AsyncSession = Depends(get_db),
):
    query = select(Opportunity).order_by(Opportunity.created_at.desc())
    if status:
        query = query.where(Opportunity.status == status)
    if category:
        query = query.where(Opportunity.category == category)
    if impact:
        query = query.where(Opportunity.impact == impact)
    if report_id:
        query = query.where(Opportunity.report_id == report_id)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/{opp_id}", response_model=OpportunityResponse)
async def get_opportunity(
    opp_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    opp = await db.get(Opportunity, opp_id)
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    return opp


@router.patch("/{opp_id}", response_model=OpportunityResponse)
async def update_opportunity(
    opp_id: UUID,
    data: OpportunityUpdate,
    db: AsyncSession = Depends(get_db),
):
    opp = await db.get(Opportunity, opp_id)
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found")

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(opp, field, value)

    await db.commit()
    await db.refresh(opp)
    return opp


@router.post("/bulk-update")
async def bulk_update_opportunities(
    opp_ids: list[UUID],
    data: OpportunityUpdate,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Opportunity).where(Opportunity.id.in_(opp_ids))
    )
    opps = result.scalars().all()

    update_data = data.model_dump(exclude_unset=True)
    for opp in opps:
        for field, value in update_data.items():
            setattr(opp, field, value)

    await db.commit()
    return {"updated": len(opps)}
```

**Step 4: Add to router in `backend/app/api/router.py`**

```python
from fastapi import APIRouter

from app.api.v1.research import router as research_router
from app.api.v1.reports import router as reports_router
from app.api.v1.opportunities import router as opportunities_router

api_router = APIRouter()
api_router.include_router(research_router)
api_router.include_router(reports_router)
api_router.include_router(opportunities_router)
```

**Step 5: Run tests**

```bash
cd backend && pytest tests/test_api_opportunities.py -v
```

Expected: PASS

**Step 6: Commit**

```bash
git add -A && git commit -m "feat: opportunities API endpoints with filtering and bulk update"
```

---

### Task 13: SSE Endpoint for Research Progress

**Files:**
- Create: `backend/app/api/v1/events.py`
- Modify: `backend/app/api/router.py`

**Step 1: Create `backend/app/api/v1/events.py`**

```python
import asyncio
import json
from uuid import UUID

from fastapi import APIRouter, Depends
from sse_starlette.sse import EventSourceResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.models.research_job import ResearchJob

router = APIRouter(prefix="/events", tags=["events"])


@router.get("/research/{job_id}")
async def research_progress(
    job_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    async def event_generator():
        last_status = None
        while True:
            # Refresh session to get latest data
            async with db.begin():
                job = await db.get(ResearchJob, job_id)
                if not job:
                    yield {"event": "error", "data": json.dumps({"error": "Job not found"})}
                    return

                current_status = job.status.value
                if current_status != last_status:
                    last_status = current_status
                    yield {
                        "event": "status",
                        "data": json.dumps({
                            "job_id": str(job.id),
                            "status": current_status,
                            "topic": job.topic,
                        }),
                    }

                if current_status in ("completed", "failed", "reviewing"):
                    yield {
                        "event": "done",
                        "data": json.dumps({
                            "job_id": str(job.id),
                            "status": current_status,
                        }),
                    }
                    return

            await asyncio.sleep(5)

    return EventSourceResponse(event_generator())
```

**Step 2: Add to router**

```python
from fastapi import APIRouter

from app.api.v1.research import router as research_router
from app.api.v1.reports import router as reports_router
from app.api.v1.opportunities import router as opportunities_router
from app.api.v1.events import router as events_router

api_router = APIRouter()
api_router.include_router(research_router)
api_router.include_router(reports_router)
api_router.include_router(opportunities_router)
api_router.include_router(events_router)
```

**Step 3: Commit**

```bash
git add -A && git commit -m "feat: SSE endpoint for real-time research progress updates"
```

---

### Task 14: Frontend Project Scaffolding

**Files:**
- Create: `frontend/` (via Vite scaffold)
- Create: `frontend/src/api/client.ts`
- Create: `frontend/.env`

**Step 1: Scaffold React + TypeScript + Vite project**

```bash
cd /Users/harendraprasad/Coding/research-report && npm create vite@latest frontend -- --template react-ts
```

**Step 2: Install dependencies**

```bash
cd frontend && npm install && npm install -D tailwindcss @tailwindcss/vite && npm install @tanstack/react-query react-router-dom recharts
```

**Step 3: Configure Tailwind in `vite.config.ts`**

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
```

**Step 4: Add Tailwind import to `src/index.css`**

```css
@import "tailwindcss";
```

**Step 5: Create `frontend/.env`**

```env
VITE_API_URL=http://localhost:8000/api/v1
```

**Step 6: Create `frontend/src/api/client.ts`**

```typescript
const API_URL = import.meta.env.VITE_API_URL;

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }
  return response.json();
}

export const api = {
  // Research
  createResearch: (data: { topic: string; context?: string }) =>
    request<any>("/research/", { method: "POST", body: JSON.stringify(data) }),
  listResearch: () => request<any[]>("/research/"),
  getResearch: (id: string) => request<any>(`/research/${id}`),
  retryResearch: (id: string) =>
    request<any>(`/research/${id}/retry`, { method: "POST" }),

  // Reports
  listReports: (params?: Record<string, string>) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return request<any[]>(`/reports/${query}`);
  },
  getReport: (id: string) => request<any>(`/reports/${id}`),
  updateReport: (id: string, data: any) =>
    request<any>(`/reports/${id}`, { method: "PATCH", body: JSON.stringify(data) }),

  // Opportunities
  listOpportunities: (params?: Record<string, string>) => {
    const query = params ? `?${new URLSearchParams(params)}` : "";
    return request<any[]>(`/opportunities/${query}`);
  },
  getOpportunity: (id: string) => request<any>(`/opportunities/${id}`),
  updateOpportunity: (id: string, data: any) =>
    request<any>(`/opportunities/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  bulkUpdateOpportunities: (ids: string[], data: any) =>
    request<any>("/opportunities/bulk-update", {
      method: "POST",
      body: JSON.stringify({ opp_ids: ids, ...data }),
    }),

  // SSE
  researchEvents: (jobId: string) =>
    new EventSource(`${API_URL}/events/research/${jobId}`),
};
```

**Step 7: Commit**

```bash
git add -A && git commit -m "feat: frontend scaffolding with React, TypeScript, Vite, Tailwind, and API client"
```

---

### Task 15: Frontend — App Layout and Routing

**Files:**
- Create: `frontend/src/App.tsx`
- Create: `frontend/src/pages/ResearchLauncher.tsx`
- Create: `frontend/src/pages/ReportList.tsx`
- Create: `frontend/src/pages/ReportView.tsx`
- Create: `frontend/src/pages/OpportunitiesTracker.tsx`
- Create: `frontend/src/components/Layout.tsx`
- Modify: `frontend/src/main.tsx`

**Step 1: Create `frontend/src/components/Layout.tsx`**

```tsx
import { Link, Outlet, useLocation } from "react-router-dom";

const navItems = [
  { path: "/", label: "Research" },
  { path: "/reports", label: "Reports" },
  { path: "/opportunities", label: "Opportunities" },
];

export default function Layout() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <span className="text-xl font-bold text-gray-900">
                Research Report
              </span>
              <div className="ml-10 flex space-x-4">
                {navItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`px-3 py-2 rounded-md text-sm font-medium ${
                      location.pathname === item.path
                        ? "bg-gray-900 text-white"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
    </div>
  );
}
```

**Step 2: Create page stubs**

`frontend/src/pages/ResearchLauncher.tsx`:
```tsx
export default function ResearchLauncher() {
  return <div><h1 className="text-2xl font-bold">Research Launcher</h1></div>;
}
```

`frontend/src/pages/ReportList.tsx`:
```tsx
export default function ReportList() {
  return <div><h1 className="text-2xl font-bold">Reports</h1></div>;
}
```

`frontend/src/pages/ReportView.tsx`:
```tsx
export default function ReportView() {
  return <div><h1 className="text-2xl font-bold">Report</h1></div>;
}
```

`frontend/src/pages/OpportunitiesTracker.tsx`:
```tsx
export default function OpportunitiesTracker() {
  return <div><h1 className="text-2xl font-bold">Opportunities</h1></div>;
}
```

**Step 3: Update `frontend/src/App.tsx`**

```tsx
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Layout from "./components/Layout";
import ResearchLauncher from "./pages/ResearchLauncher";
import ReportList from "./pages/ReportList";
import ReportView from "./pages/ReportView";
import OpportunitiesTracker from "./pages/OpportunitiesTracker";

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<ResearchLauncher />} />
            <Route path="/reports" element={<ReportList />} />
            <Route path="/reports/:id" element={<ReportView />} />
            <Route path="/opportunities" element={<OpportunitiesTracker />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
```

**Step 4: Update `frontend/src/main.tsx`**

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

**Step 5: Verify frontend builds**

```bash
cd frontend && npm run build
```

Expected: Build succeeds

**Step 6: Commit**

```bash
git add -A && git commit -m "feat: frontend routing with layout and page stubs"
```

---

### Task 16: Frontend — Research Launcher Page

**Files:**
- Modify: `frontend/src/pages/ResearchLauncher.tsx`
- Create: `frontend/src/hooks/useResearchJobs.ts`

**Step 1: Create `frontend/src/hooks/useResearchJobs.ts`**

```typescript
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";

export function useResearchJobs() {
  return useQuery({ queryKey: ["research"], queryFn: api.listResearch });
}

export function useCreateResearch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.createResearch,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["research"] }),
  });
}
```

**Step 2: Build full `ResearchLauncher.tsx`**

```tsx
import { useState, useEffect } from "react";
import { useResearchJobs, useCreateResearch } from "../hooks/useResearchJobs";
import { api } from "../api/client";

export default function ResearchLauncher() {
  const [topic, setTopic] = useState("");
  const [context, setContext] = useState("");
  const { data: jobs, isLoading } = useResearchJobs();
  const createResearch = useCreateResearch();
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    const result = await createResearch.mutateAsync({
      topic: topic.trim(),
      context: context.trim() || undefined,
    });
    setActiveJobId(result.id);
    setTopic("");
    setContext("");
  };

  useEffect(() => {
    if (!activeJobId) return;
    const eventSource = api.researchEvents(activeJobId);
    eventSource.addEventListener("status", (e) => {
      const data = JSON.parse(e.data);
      setLiveStatus(data.status);
    });
    eventSource.addEventListener("done", () => {
      eventSource.close();
      setActiveJobId(null);
      setLiveStatus(null);
    });
    eventSource.onerror = () => {
      eventSource.close();
    };
    return () => eventSource.close();
  }, [activeJobId]);

  const statusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: "bg-yellow-100 text-yellow-800",
      researching: "bg-blue-100 text-blue-800",
      generating: "bg-purple-100 text-purple-800",
      reviewing: "bg-green-100 text-green-800",
      completed: "bg-green-200 text-green-900",
      failed: "bg-red-100 text-red-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Research Launcher</h1>
        <p className="mt-1 text-gray-600">
          Start a new deep research investigation on any topic.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Topic</label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., AI agent frameworks comparison 2026"
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Context (optional)
          </label>
          <textarea
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder="Focus areas, constraints, specific angles..."
            rows={3}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border"
          />
        </div>
        <button
          type="submit"
          disabled={createResearch.isPending || !topic.trim()}
          className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
        >
          {createResearch.isPending ? "Starting..." : "Start Research"}
        </button>
      </form>

      {liveStatus && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-blue-800">
            Research in progress: <strong>{liveStatus}</strong>
          </p>
        </div>
      )}

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Research</h2>
        {isLoading ? (
          <p className="text-gray-500">Loading...</p>
        ) : (
          <div className="space-y-3">
            {jobs?.map((job: any) => (
              <div
                key={job.id}
                className="bg-white p-4 rounded-lg shadow flex items-center justify-between"
              >
                <div>
                  <p className="font-medium text-gray-900">{job.topic}</p>
                  <p className="text-sm text-gray-500">
                    {new Date(job.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${statusColor(job.status)}`}
                >
                  {job.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
```

**Step 3: Verify build**

```bash
cd frontend && npm run build
```

Expected: Build succeeds

**Step 4: Commit**

```bash
git add -A && git commit -m "feat: research launcher page with topic input, SSE progress, and job history"
```

---

### Task 17: Frontend — Report List and Report View Pages

**Files:**
- Modify: `frontend/src/pages/ReportList.tsx`
- Modify: `frontend/src/pages/ReportView.tsx`
- Create: `frontend/src/hooks/useReports.ts`

**Step 1: Create `frontend/src/hooks/useReports.ts`**

```typescript
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";

export function useReports(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["reports", params],
    queryFn: () => api.listReports(params),
  });
}

export function useReport(id: string) {
  return useQuery({
    queryKey: ["reports", id],
    queryFn: () => api.getReport(id),
    enabled: !!id,
  });
}

export function useUpdateReport(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => api.updateReport(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reports", id] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });
}
```

**Step 2: Build `ReportList.tsx`**

```tsx
import { Link } from "react-router-dom";
import { useReports } from "../hooks/useReports";

export default function ReportList() {
  const { data: reports, isLoading } = useReports();

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      draft: "bg-yellow-100 text-yellow-800",
      reviewed: "bg-green-100 text-green-800",
      archived: "bg-gray-100 text-gray-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
      {isLoading ? (
        <p className="text-gray-500">Loading reports...</p>
      ) : reports?.length === 0 ? (
        <p className="text-gray-500">No reports yet. Start a research job first.</p>
      ) : (
        <div className="grid gap-4">
          {reports?.map((report: any) => (
            <Link
              key={report.id}
              to={`/reports/${report.id}`}
              className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {report.title}
                  </h2>
                  <p className="mt-1 text-gray-600 line-clamp-2">
                    {report.summary}
                  </p>
                  <p className="mt-2 text-sm text-gray-400">
                    {new Date(report.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${statusBadge(report.status)}`}
                >
                  {report.status}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
```

**Step 3: Build `ReportView.tsx`**

```tsx
import { useParams, Link } from "react-router-dom";
import { useReport, useUpdateReport } from "../hooks/useReports";
import { api } from "../api/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export default function ReportView() {
  const { id } = useParams<{ id: string }>();
  const { data: report, isLoading } = useReport(id!);
  const updateReport = useUpdateReport(id!);
  const queryClient = useQueryClient();

  const { data: opportunities } = useQuery({
    queryKey: ["opportunities", { report_id: id }],
    queryFn: () => api.listOpportunities({ report_id: id! }),
    enabled: !!id,
  });

  const updateOpp = useMutation({
    mutationFn: ({ oppId, data }: { oppId: string; data: any }) =>
      api.updateOpportunity(oppId, data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["opportunities"] }),
  });

  if (isLoading) return <p className="text-gray-500">Loading report...</p>;
  if (!report) return <p className="text-red-500">Report not found.</p>;

  const sections = report.content?.sections || [];
  const sources = report.content?.sources || [];

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <Link to="/reports" className="text-blue-600 hover:underline text-sm">
            Back to Reports
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mt-2">
            {report.title}
          </h1>
        </div>
        {report.status === "draft" && (
          <button
            onClick={() => updateReport.mutate({ status: "reviewed" })}
            className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
          >
            Mark as Reviewed
          </button>
        )}
      </div>

      {report.summary && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h2 className="font-semibold text-blue-900">Executive Summary</h2>
          <p className="mt-2 text-blue-800">{report.summary}</p>
        </div>
      )}

      {sections.map((section: any, i: number) => (
        <div key={i} className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold text-gray-900">
            {section.heading}
          </h2>
          <div className="mt-3 text-gray-700 whitespace-pre-wrap">
            {section.content}
          </div>
        </div>
      ))}

      {opportunities && opportunities.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Highlighted Opportunities
          </h2>
          <div className="grid gap-4">
            {opportunities.map((opp: any) => (
              <div
                key={opp.id}
                className="bg-amber-50 border border-amber-200 rounded-lg p-4"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold text-amber-900">{opp.title}</h3>
                    <p className="mt-1 text-amber-800">{opp.description}</p>
                    <div className="mt-2 flex gap-2">
                      {opp.category && (
                        <span className="text-xs bg-amber-200 text-amber-900 px-2 py-1 rounded">
                          {opp.category}
                        </span>
                      )}
                      {opp.confidence && (
                        <span className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded">
                          {Math.round(opp.confidence * 100)}% confidence
                        </span>
                      )}
                      {opp.impact && (
                        <span className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded">
                          {opp.impact} impact
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {opp.status === "suggested" && (
                      <>
                        <button
                          onClick={() =>
                            updateOpp.mutate({
                              oppId: opp.id,
                              data: { status: "accepted" },
                            })
                          }
                          className="text-xs bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() =>
                            updateOpp.mutate({
                              oppId: opp.id,
                              data: { status: "dismissed" },
                            })
                          }
                          className="text-xs bg-gray-400 text-white px-3 py-1 rounded hover:bg-gray-500"
                        >
                          Dismiss
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {sources.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold text-gray-900">Sources</h2>
          <ul className="mt-3 list-disc list-inside text-gray-700">
            {sources.map((source: string, i: number) => (
              <li key={i}>{source}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
```

**Step 4: Verify build**

```bash
cd frontend && npm run build
```

Expected: Build succeeds

**Step 5: Commit**

```bash
git add -A && git commit -m "feat: report list and detail view pages with opportunity review"
```

---

### Task 18: Frontend — Opportunities Tracker Page

**Files:**
- Modify: `frontend/src/pages/OpportunitiesTracker.tsx`
- Create: `frontend/src/hooks/useOpportunities.ts`

**Step 1: Create `frontend/src/hooks/useOpportunities.ts`**

```typescript
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";

export function useOpportunities(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["opportunities", params],
    queryFn: () => api.listOpportunities(params),
  });
}

export function useUpdateOpportunity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      api.updateOpportunity(id, data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["opportunities"] }),
  });
}
```

**Step 2: Build full `OpportunitiesTracker.tsx`**

```tsx
import { useState } from "react";
import { useOpportunities, useUpdateOpportunity } from "../hooks/useOpportunities";
import { Link } from "react-router-dom";

const STATUS_OPTIONS = ["suggested", "accepted", "dismissed", "in_progress", "acted_on"];
const IMPACT_OPTIONS = ["low", "medium", "high"];

export default function OpportunitiesTracker() {
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [impactFilter, setImpactFilter] = useState<string>("");

  const params: Record<string, string> = {};
  if (statusFilter) params.status = statusFilter;
  if (categoryFilter) params.category = categoryFilter;
  if (impactFilter) params.impact = impactFilter;

  const { data: opportunities, isLoading } = useOpportunities(
    Object.keys(params).length > 0 ? params : undefined
  );
  const updateOpp = useUpdateOpportunity();

  const confidenceBar = (confidence: number) => {
    const width = Math.round(confidence * 100);
    return (
      <div className="w-24 bg-gray-200 rounded-full h-2">
        <div
          className="bg-blue-600 h-2 rounded-full"
          style={{ width: `${width}%` }}
        />
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Opportunities Tracker</h1>

      <div className="flex gap-4 flex-wrap">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border rounded-md px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={impactFilter}
          onChange={(e) => setImpactFilter(e.target.value)}
          className="border rounded-md px-3 py-2 text-sm"
        >
          <option value="">All impacts</option>
          {IMPACT_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          type="text"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          placeholder="Filter by category..."
          className="border rounded-md px-3 py-2 text-sm"
        />
      </div>

      {isLoading ? (
        <p className="text-gray-500">Loading opportunities...</p>
      ) : opportunities?.length === 0 ? (
        <p className="text-gray-500">No opportunities found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white rounded-lg shadow">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Title
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Category
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Confidence
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Impact
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {opportunities?.map((opp: any) => (
                <tr key={opp.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-gray-900">{opp.title}</p>
                      <p className="text-sm text-gray-500 line-clamp-1">
                        {opp.description}
                      </p>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                      {opp.category || "—"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {opp.confidence ? (
                      <div className="flex items-center gap-2">
                        {confidenceBar(opp.confidence)}
                        <span className="text-xs text-gray-500">
                          {Math.round(opp.confidence * 100)}%
                        </span>
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs">{opp.impact || "—"}</span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={opp.status}
                      onChange={(e) =>
                        updateOpp.mutate({
                          id: opp.id,
                          data: { status: e.target.value },
                        })
                      }
                      className="text-xs border rounded px-2 py-1"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/reports/${opp.report_id}`}
                      className="text-blue-600 hover:underline text-xs"
                    >
                      View Report
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
```

**Step 3: Verify build**

```bash
cd frontend && npm run build
```

Expected: Build succeeds

**Step 4: Commit**

```bash
git add -A && git commit -m "feat: opportunities tracker page with filtering and inline status updates"
```

---

### Task 19: Frontend Dockerfile and .env Setup

**Files:**
- Create: `frontend/Dockerfile`
- Create: `frontend/nginx.conf`

**Step 1: Create `frontend/Dockerfile`**

```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

**Step 2: Create `frontend/nginx.conf`**

```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

**Step 3: Commit**

```bash
git add -A && git commit -m "feat: frontend Dockerfile with nginx for SPA serving"
```

---

### Task 20: Integration Test and Final Verification

**Files:**
- Run all backend tests
- Run frontend build
- Verify docker-compose starts all services

**Step 1: Run all backend tests**

```bash
cd backend && pytest tests/ -v --tb=short
```

Expected: All tests pass

**Step 2: Run frontend build**

```bash
cd frontend && npm run build
```

Expected: Build succeeds with no errors

**Step 3: Verify docker-compose (backend)**

```bash
cd backend && docker compose config
```

Expected: Valid compose config

**Step 4: Commit any fixes**

```bash
git add -A && git commit -m "chore: integration verification — all tests pass, builds succeed"
```

---

## Summary

| Task | Component | Description |
|------|-----------|-------------|
| 1 | Backend | Project scaffolding, FastAPI app, config, health check |
| 2 | Infra | Docker Compose with Postgres, Redis, API, Celery |
| 3 | Backend | SQLAlchemy models (ResearchJob, Report, Opportunity) |
| 4 | Backend | Alembic migrations setup |
| 5 | Backend | Pydantic schemas for API validation |
| 6 | Backend | Gemini deep research service |
| 7 | Backend | Report generator service (LLM-based structuring) |
| 8 | Backend | Opportunity extractor service |
| 9 | Backend | Celery setup + research pipeline task |
| 10 | Backend | Research API endpoints |
| 11 | Backend | Reports API endpoints |
| 12 | Backend | Opportunities API endpoints |
| 13 | Backend | SSE endpoint for real-time progress |
| 14 | Frontend | Vite + React + TypeScript + Tailwind scaffolding |
| 15 | Frontend | App layout, routing, page stubs |
| 16 | Frontend | Research Launcher page |
| 17 | Frontend | Report list and detail view pages |
| 18 | Frontend | Opportunities Tracker page |
| 19 | Frontend | Dockerfile + nginx config |
| 20 | Integration | Full test run + build verification |
