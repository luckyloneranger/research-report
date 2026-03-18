# Research Report

An agentic research system that uses Google Gemini's deep research API to generate comprehensive reports on any topic, with AI-extracted opportunity tracking and a web dashboard for managing insights.

## Features

- **Deep Research** — Submit any topic and get a structured, multi-section research report powered by Gemini's deep research agent
- **AI Opportunity Extraction** — Automatically identifies business opportunities, technology trends, and market gaps with confidence scores
- **Opportunity Tracker** — Filter, sort, bulk-manage, and track opportunities across all reports with notes, deadlines, and outcomes
- **Real-time Progress** — SSE-based live status updates with step-by-step progress indication
- **Markdown Reports** — Full markdown rendering with table of contents, source enrichment, and export to file
- **Concurrent Processing** — Async architecture handles 1000+ simultaneous research jobs in a single worker process
- **Keyboard Shortcuts** — Power-user navigation (`?` for help, `N` for new research, `/` for search)

## Architecture

```
┌──────────────┐     ┌──────────────┐     ┌──────────────────────┐
│   React SPA  │────▶│  FastAPI API  │────▶│   Redis Streams      │
│  (port 5173) │◀────│  (port 8000)  │     │   (job queue)        │
└──────────────┘ SSE └──────┬───────┘     └──────────┬───────────┘
                            │                         │
                     ┌──────┴───────┐     ┌──────────┴───────────┐
                     │  PostgreSQL   │◀────│  Async Worker        │
                     │  (port 5432)  │     │  (asyncio + httpx)   │
                     └──────────────┘     │  1000+ concurrent    │
                                          │  Gemini polls        │
                                          └──────────────────────┘
```

**Backend:** FastAPI, SQLAlchemy 2.0 (async), PostgreSQL 16, Redis 7, Alembic

**Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, React Router

**Worker:** Pure asyncio polling service with httpx for non-blocking Gemini API calls

## Quick Start

### Prerequisites

- Python 3.12+
- Node.js 20+
- Docker (for PostgreSQL and Redis)
- [Google AI Studio API key](https://aistudio.google.com/apikey)

### Setup

```bash
# Clone
git clone https://github.com/<your-username>/research-report.git
cd research-report

# Start infrastructure
cd backend
docker compose up db redis -d

# Backend
cp .env.example .env
# Edit .env and set RR_GEMINI_API_KEY=your-key-here
python -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
alembic upgrade head

# Frontend
cd ../frontend
npm install
```

### Run

Open three terminals:

```bash
# Terminal 1: API server
cd backend && source .venv/bin/activate
uvicorn app.main:app --port 8000 --reload

# Terminal 2: Async worker
cd backend && source .venv/bin/activate
python -m app.worker

# Terminal 3: Frontend
cd frontend
npm run dev
```

Open **http://localhost:5173**

### Docker (full stack)

```bash
cd backend
cp .env.example .env
# Edit .env with your Gemini API key (use db/redis hostnames, not localhost)
docker compose up
```

## Usage

1. **Research** — Enter a topic and optional context, click "Start research". The progress stepper shows each stage in real-time.

2. **Reports** — Browse generated reports with markdown-rendered content, table of contents, and enriched source links. Export as markdown. Mark as reviewed or archived.

3. **Opportunities** — AI extracts opportunities with confidence scores and impact ratings. Accept, dismiss, or track them. Add notes, deadlines, and outcomes. Use bulk actions for triage. Filter by status, category, or impact.

## API

The backend exposes a versioned REST API at `/api/v1/`:

| Endpoint | Methods | Description |
|----------|---------|-------------|
| `/research/` | GET, POST | List/create research jobs |
| `/research/{id}` | GET, DELETE | Get/delete a research job |
| `/research/{id}/retry` | POST | Retry a failed job |
| `/reports/` | GET | List reports (search, sort, pagination) |
| `/reports/{id}` | GET, PATCH, DELETE | Get/update/delete a report |
| `/reports/{id}/export` | GET | Export as markdown |
| `/opportunities/` | GET, POST | List/create opportunities |
| `/opportunities/{id}` | GET, PATCH, DELETE | Get/update/delete an opportunity |
| `/opportunities/bulk-update` | POST | Bulk update opportunities |
| `/events/research/{id}` | GET (SSE) | Real-time research progress |
| `/health` | GET | Health check |

Interactive API docs at **http://localhost:8000/docs**

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `RR_DATABASE_URL` | `postgresql+asyncpg://...` | PostgreSQL connection |
| `RR_REDIS_URL` | `redis://localhost:6379/0` | Redis connection |
| `RR_GEMINI_API_KEY` | — | Google AI Studio API key (required) |
| `RR_GEMINI_AGENT` | `deep-research-pro-preview-12-2025` | Gemini deep research agent |
| `RR_REPORT_MODEL` | `gemini-2.5-flash` | Model for report structuring |
| `RR_POLLING_TIMEOUT_SECONDS` | `1800` | Max polling time per job (30 min) |
| `RR_CORS_ORIGINS` | `["http://localhost:5173"]` | Allowed CORS origins |

## Testing

```bash
cd backend
pytest tests/ -v          # 35 tests
pytest tests/ -v --cov    # With coverage
```

## Tech Stack

| Layer | Technology |
|-------|------------|
| API | FastAPI, Pydantic v2, SSE-Starlette |
| Database | PostgreSQL 16, SQLAlchemy 2.0 (async), Alembic |
| Queue | Redis Streams |
| Worker | asyncio, httpx, redis.asyncio |
| AI | Google Gemini (deep research + structured generation) |
| Frontend | React 19, TypeScript, Vite 7, Tailwind CSS 4 |
| State | TanStack Query (React Query) |
| Routing | React Router v7 |
| UI | Custom components, Void Space dark theme, DM Sans font |

## License

MIT
