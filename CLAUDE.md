# CLAUDE.md

## Project Overview

Research Report is an agentic workflow system that generates deep research reports using Gemini's deep research API, structures them into readable documents with AI-highlighted opportunities, and provides a dashboard for tracking those opportunities.

## Architecture

- **Backend:** Python 3.12, FastAPI, SQLAlchemy 2.0 (async), PostgreSQL, Redis Streams
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, React Router
- **Worker:** Async polling service using `asyncio` + `httpx` (handles 1000+ concurrent research jobs in a single process)
- **Queue:** Redis Streams (replaced Celery for non-blocking I/O)

## Project Structure

```
research-report/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app entry
│   │   ├── config.py            # Pydantic settings (env prefix: RR_)
│   │   ├── db.py                # Async SQLAlchemy engine + session
│   │   ├── redis.py             # Async Redis dependency
│   │   ├── worker.py            # Async polling service (replaces Celery)
│   │   ├── models/              # SQLAlchemy models (research_job, report, opportunity)
│   │   ├── schemas/             # Pydantic schemas (API + LLM output validation)
│   │   ├── api/v1/              # FastAPI route handlers
│   │   └── services/            # Gemini client, report generator, opportunity extractor
│   ├── alembic/                 # Database migrations
│   ├── tests/                   # pytest (35 tests, async, SQLite in-memory)
│   ├── docker-compose.yml       # Postgres, Redis, API, Worker
│   └── pyproject.toml
├── frontend/
│   ├── src/
│   │   ├── api/client.ts        # Typed API client
│   │   ├── types.ts             # All TypeScript interfaces
│   │   ├── components/          # Layout, Pagination, ConfirmDialog, ErrorBoundary, etc.
│   │   ├── pages/               # ResearchLauncher, ReportList, ReportView, OpportunitiesTracker
│   │   ├── hooks/               # React Query hooks + keyboard shortcuts
│   │   └── utils/status.ts      # Shared status styling
│   └── package.json
└── docs/plans/                  # Design and implementation planning docs
```

## Key Commands

```bash
# Backend
cd backend
pip install -e ".[dev]"                    # Install deps
docker compose up db redis -d              # Start infrastructure
alembic upgrade head                       # Run migrations
uvicorn app.main:app --port 8000 --reload  # Start API
python -m app.worker                       # Start async worker
pytest tests/ -v                           # Run tests (35 tests)

# Frontend
cd frontend
npm install                                # Install deps
npm run dev                                # Start dev server (port 5173)
npm run build                              # Production build
npx tsc --noEmit                           # Type check
```

## Environment Variables

All variables use the `RR_` prefix. Copy `backend/.env.example` to `backend/.env`:

- `RR_DATABASE_URL` — PostgreSQL connection string (use `+asyncpg` driver)
- `RR_REDIS_URL` — Redis connection string
- `RR_GEMINI_API_KEY` — Google AI Studio API key
- `RR_GEMINI_AGENT` — Deep research agent name (default: `deep-research-pro-preview-12-2025`)
- `RR_REPORT_MODEL` — Model for report structuring (default: `gemini-2.5-flash`)
- `RR_POLLING_TIMEOUT_SECONDS` — Max polling time per job (default: 1800)
- `RR_CORS_ORIGINS` — Allowed CORS origins

## Conventions

- Backend uses async everywhere (FastAPI, SQLAlchemy, Redis, httpx)
- Services (`gemini.py`, `report_generator.py`) use sync `google-genai` SDK; worker wraps them in `asyncio.to_thread()`
- All list API endpoints support `limit`, `offset`, `search`, `sort_by`, `sort_order` and return `X-Total-Count` header
- Frontend uses CSS variables (Void Space dark palette) with inline `style={{ }}` + Tailwind classes
- Status styling is centralized in `frontend/src/utils/status.ts`
- All API responses are typed via `frontend/src/types.ts`
- Tests use in-memory SQLite with `aiosqlite` and dependency overrides for DB + Redis

## Data Flow

1. User submits topic → FastAPI creates `ResearchJob` in DB → publishes to Redis Stream `research_jobs`
2. Async worker picks up job → calls Gemini deep research API via `httpx` → polls every 10s (non-blocking)
3. On completion → structures raw research into report via Gemini → extracts opportunities → saves to DB
4. Frontend polls via SSE at `/api/v1/events/research/{job_id}` for real-time status updates
5. User reviews report (markdown rendered), accepts/dismisses opportunities in the tracker

## Models

- `ResearchJob`: topic, context, status (pending→researching→generating→reviewing→completed/failed), gemini_interaction_id, raw_research (JSONB), started_at, completed_at
- `Report`: title, summary, content (JSONB with sections + sources), linked to ResearchJob (1:1)
- `Opportunity`: title, description, category, confidence (0-1), impact (low/med/high), status (suggested→accepted→dismissed→in_progress→acted_on), notes, deadline, outcome, linked to Report (many:1)
