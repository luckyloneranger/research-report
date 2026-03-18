# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Research Report is an agentic workflow system that generates deep research reports using Gemini's deep research API, structures them into readable documents with AI-highlighted opportunities, and provides a dashboard for tracking those opportunities.

## Architecture

- **Backend:** Python 3.12, FastAPI, SQLAlchemy 2.0 (async), PostgreSQL, Redis Streams
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, React Router v7
- **Worker:** Async polling service using `asyncio` + `httpx` (handles 1000+ concurrent research jobs in a single process)
- **Queue:** Redis Streams (replaced Celery for non-blocking I/O)

## Commands

### Backend (run from `backend/`)

```bash
pip install -e ".[dev]"                    # Install deps
docker compose up db redis -d              # Start Postgres + Redis
alembic upgrade head                       # Run migrations
uvicorn app.main:app --port 8000 --reload  # Start API
python -m app.worker                       # Start async worker

# Tests
pytest tests/ -v                                          # All tests
pytest tests/test_api_research.py -v                      # Single file
pytest tests/test_api_research.py::test_create_research_job -v  # Single test
pytest tests/ -v -k "pagination"                          # By keyword
pytest tests/ -v --cov=app --cov-report=term-missing      # With coverage

# Migrations
alembic revision --autogenerate -m "describe the change"  # Generate migration
alembic upgrade head                                      # Apply
alembic downgrade -1                                      # Roll back one step
```

### Frontend (run from `frontend/`)

```bash
npm install                # Install deps
npm run dev                # Dev server (port 5173)
npm run build              # Production build (tsc -b && vite build)
npm run lint               # ESLint
npx tsc --noEmit           # Type check only
```

## Data Flow

1. User submits topic → FastAPI creates `ResearchJob` in DB → publishes to Redis Stream `research_jobs`
2. Async worker picks up job → calls Gemini deep research API via `httpx` → polls every 10s (non-blocking)
3. On completion → structures raw research into report via Gemini → extracts opportunities → saves to DB
4. Frontend polls via SSE at `/api/v1/events/research/{job_id}` for real-time status updates
5. User reviews report (markdown rendered), accepts/dismisses opportunities in the tracker

## Backend Conventions

### Adding a New Route

1. Create `app/api/v1/myresource.py` with `router = APIRouter(prefix="/myresource", tags=["myresource"])`
2. Import and include it in `app/api/router.py`: `api_router.include_router(myresource_router)`
3. Inject dependencies: `db: AsyncSession = Depends(get_db)`, `redis: Redis = Depends(get_redis)`

### List Endpoint Pattern

All list endpoints must: run a count query first, apply identical filters to both count and data queries, and set `response.headers["X-Total-Count"] = str(total)`. They accept `limit`, `offset`, `search`, `sort_by`, `sort_order`. Use `selectinload()` only when the response schema includes related data.

### JSONB/ARRAY Column Pattern

Use `.with_variant()` for cross-DB compatibility (Postgres in prod, SQLite in tests):
```python
content: Mapped[dict | None] = mapped_column(JSONB().with_variant(JSON, "sqlite"))
tags: Mapped[list[str] | None] = mapped_column(ARRAY(Text).with_variant(JSON, "sqlite"))
```
Without this, SQLite-based tests will fail.

### Pydantic Schema Pattern

- Response schemas require `model_config = {"from_attributes": True}`
- Update schemas use `field: type | None = None` so `model_dump(exclude_unset=True)` skips unset fields
- Enums are imported from the model layer, not redefined

### Alembic

- `alembic.ini` DB URL is a placeholder — the actual URL comes from `settings.database_url` in `env.py`
- New models must be imported in `alembic/env.py` for autogenerate to detect them
- Migration runner is fully async (`create_async_engine`)

### Config

All settings use `env_prefix = "RR_"` via Pydantic Settings. `settings` is a module-level singleton in `app/config.py`.

## Frontend Conventions

### Adding a New Page

1. Create `src/pages/MyPage.tsx`
2. Add `<Route path="/mypath" element={<MyPage />} />` inside the Layout route in `App.tsx`
3. Add nav link in `src/components/Layout.tsx`

### Hooks

One file per resource in `src/hooks/` (e.g., `useReports.ts`). Named exports. List hooks accept `params?: Record<string, string>` in the `queryKey`. Mutations call `queryClient.invalidateQueries` on success.

### Styling

- Dark palette via CSS variables: `var(--bg)`, `var(--surface)`, `var(--text)`, `var(--primary)`, etc.
- Pattern: `style={{ color: "var(--text-muted)" }}` for colors + Tailwind for layout (`flex`, `gap-2`, `px-4`)
- Hover effects use `onMouseEnter/onMouseLeave` mutating `e.currentTarget.style` (not Tailwind hover)
- Status badges always use `statusStyle()` from `src/utils/status.ts`

### TypeScript

- `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true` — unused vars are errors
- `verbatimModuleSyntax: true` — use `import type` for type-only imports
- All API response types in `src/types.ts`, API client in `src/api/client.ts`
- `VITE_API_URL` env var is required (no fallback) — set in `frontend/.env`

## Testing

- `pytest-asyncio` with `asyncio_mode = "auto"` — async tests work without explicit markers
- `conftest.py` overrides `get_db` → in-memory SQLite, `get_redis` → `AsyncMock` (only `xadd` mocked)
- `setup_db` fixture (`autouse=True`) creates/drops all tables per test for isolation
- HTTP client: `httpx.AsyncClient` with `ASGITransport` (no real server)
- For DB state manipulation in tests, import `TestSession` from `conftest` directly
- Service tests use `unittest.mock.patch.object` on the service's `_client` attribute

## Gotchas

- **Sync SDK in async worker:** `google-genai` SDK is synchronous. The worker uses `httpx` directly for research polling but wraps `ReportGeneratorService.generate_report` in `asyncio.to_thread()`. Never call sync SDK methods directly in `async def`.
- **Reserved column name:** `Report.metadata_` maps to DB column `"metadata"` (avoids clash with `DeclarativeBase.metadata`).
- **`celery_task_id` column:** Leftover from pre-async migration. Present in DB schema and `types.ts` but never populated. Don't remove without a migration.
- **SSE terminal event:** The SSE generator yields `{"event": "done"}` as terminal — frontend must listen for this to close the `EventSource`.
- **Worker consumer group:** Stream `research_jobs`, group `workers`, consumer `worker-1` are hardcoded. `BUSYGROUP` error on `xgroup_create` is intentionally swallowed (standard Redis Streams idempotent group creation).
- **Postgres-only array operators:** `tags` uses `ARRAY(Text)` on Postgres. Array operators (`@>`, `ANY`) only work in production, not in SQLite test DB.

## Models

- **ResearchJob:** topic, context, status (pending→researching→generating→reviewing→completed/failed), gemini_interaction_id, raw_research (JSONB)
- **Report:** title, summary, content (JSONB with sections + sources), linked to ResearchJob (1:1)
- **Opportunity:** title, description, category, confidence (0-1), impact (low/med/high), status (suggested→accepted→dismissed→in_progress→acted_on), linked to Report (many:1)

## Environment Variables

All use the `RR_` prefix. Copy `backend/.env.example` to `backend/.env`:

- `RR_DATABASE_URL` — PostgreSQL connection string (use `+asyncpg` driver)
- `RR_REDIS_URL` — Redis connection string
- `RR_GEMINI_API_KEY` — Google AI Studio API key
- `RR_GEMINI_AGENT` — Deep research agent name (default: `deep-research-pro-preview-12-2025`)
- `RR_REPORT_MODEL` — Model for report structuring (default: `gemini-2.5-flash`)
- `RR_POLLING_TIMEOUT_SECONDS` — Max polling time per job (default: 1800)
- `RR_CORS_ORIGINS` — Allowed CORS origins

Frontend requires `VITE_API_URL` in `frontend/.env` (e.g., `http://localhost:8000/api/v1`).
