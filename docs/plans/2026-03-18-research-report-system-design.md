# Research Report System — Design Document

**Date:** 2026-03-18
**Status:** Approved

## Overview

An agentic workflow system that generates deep research reports on any topic using Gemini's deep research API, presents them via a web dashboard, and extracts structured opportunities for tracking.

## Requirements

- **Multi-domain:** Works across any topic (market, tech, finance, etc.)
- **Semi-automated:** Human-in-the-loop checkpoints for review before finalizing
- **Split architecture:** Backend API fully decoupled from frontend SPA — supports multiple clients
- **Web dashboard:** Browse, search, and manage reports and opportunities
- **Opportunity tracking:** AI-highlighted opportunities + structured tracker with filtering/tagging
- **Tech stack:** Python (FastAPI) backend, React (TypeScript) frontend, PostgreSQL, Redis + Celery

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│              React Frontend (Standalone SPA)              │
│  ┌──────────┐  ┌──────────┐  ┌────────────────────────┐ │
│  │ Research  │  │ Report   │  │ Opportunities Tracker  │ │
│  │ Launcher  │  │ Viewer   │  │ (filter, tag, track)   │ │
│  └──────────┘  └──────────┘  └────────────────────────┘ │
└───────────────────────┬─────────────────────────────────┘
                        │ REST API (versioned: /api/v1/)
┌───────────────────────┴─────────────────────────────────┐
│            FastAPI Backend (Standalone API)               │
│  ┌──────────┐  ┌──────────┐  ┌────────────────────────┐ │
│  │ Research  │  │ Report   │  │ Opportunity            │ │
│  │ API       │  │ API      │  │ API                    │ │
│  └─────┬────┘  └──────────┘  └────────────────────────┘ │
│        │                                                 │
│  ┌─────┴────────────────────────────────────────────────┐│
│  │ Celery Workers                                        ││
│  │  ┌─────────────┐  ┌──────────────┐  ┌─────────────┐ ││
│  │  │ Gemini Deep  │  │ Report       │  │ Opportunity  │ ││
│  │  │ Research     │→ │ Generation   │→ │ Extraction   │ ││
│  │  │ Task         │  │ Task         │  │ Task         │ ││
│  │  └─────────────┘  └──────────────┘  └─────────────┘ ││
│  └──────────────────────────────────────────────────────┘│
└───────────────────────┬─────────────────────────────────┘
                        │
        ┌───────────────┼───────────────┐
        │               │               │
   ┌────┴────┐   ┌──────┴──────┐  ┌────┴────┐
   │PostgreSQL│   │    Redis     │  │ Gemini  │
   │(reports, │   │(task queue,  │  │   API   │
   │ opps)    │   │  caching)    │  │         │
   └─────────┘   └─────────────┘  └─────────┘
```

## Data Model

### Research Job

| Field              | Type     | Description                                          |
|--------------------|----------|------------------------------------------------------|
| id                 | UUID     | Primary key                                          |
| topic              | text     | User-provided research topic                         |
| context            | text     | Optional constraints/focus areas                     |
| status             | enum     | pending → researching → generating → reviewing → completed / failed |
| gemini_research_id | text     | External Gemini reference                            |
| research_plan      | JSONB    | Gemini's proposed research plan (for user review)    |
| raw_research       | JSONB    | Raw Gemini response                                  |
| error              | text     | Error details if failed                              |
| created_at         | datetime |                                                      |
| updated_at         | datetime |                                                      |

### Report

| Field           | Type     | Description                                    |
|-----------------|----------|------------------------------------------------|
| id              | UUID     | Primary key                                    |
| research_job_id | UUID FK  | Link to research job                           |
| title           | text     | Generated report title                         |
| summary         | text     | Executive summary                              |
| content         | JSONB    | Structured sections with inline highlights     |
| metadata        | JSONB    | Source count, research depth, etc.              |
| status          | enum     | draft → reviewed → archived                    |
| created_at      | datetime |                                                |
| updated_at      | datetime |                                                |

### Opportunity

| Field       | Type      | Description                                             |
|-------------|-----------|---------------------------------------------------------|
| id          | UUID      | Primary key                                             |
| report_id   | UUID FK   | Link to source report                                   |
| title       | text      | Opportunity title                                       |
| description | text      | Detailed description                                    |
| category    | text      | e.g., "market gap", "technology trend", "competitive advantage" |
| confidence  | float     | AI confidence (0-1)                                     |
| impact      | enum      | low / medium / high                                     |
| tags        | text[]    | User-customizable tags                                  |
| status      | enum      | suggested → accepted → dismissed → in_progress → acted_on |
| notes       | text      | User's notes                                            |
| created_at  | datetime  |                                                         |
| updated_at  | datetime  |                                                         |

## Research Pipeline

### Step 1: Initiate Research
User submits a topic (with optional context/constraints). FastAPI creates a research job and enqueues it to Celery.

### Step 2: Research Plan Review (Human Checkpoint #1)
Gemini returns a research plan (sub-queries it will investigate). The plan is surfaced to the user for review. User can approve, adjust focus areas, or add sub-questions.

### Step 3: Execute Deep Research
Celery worker calls Gemini's deep research API with the approved plan. Polls for status. Progress updates streamed to frontend via SSE.

### Step 4: Report Generation
Raw research is structured into a report with sections: overview, key findings, detailed analysis, sources. AI highlights potential opportunities inline.

### Step 5: Report Review (Human Checkpoint #2)
User reviews the generated report:
- Edit sections
- Accept/dismiss suggested opportunities
- Add notes
- Request deeper research on sub-topics (spawns new job)

### Step 6: Opportunity Extraction
Accepted opportunities are extracted into structured objects and added to the tracker.

## Frontend Views

### Research Launcher
- Topic input with optional context/constraints
- Research history
- Active job status with real-time progress (SSE)
- Research plan review/approval

### Report Viewer
- Report list (filterable by date, status, topic)
- Full report with structured sections and highlighted opportunities
- Actions: accept/dismiss opportunities, add notes, drill deeper
- Export: Markdown, PDF

### Opportunities Tracker
- Table/kanban view across all reports
- Filters: category, confidence, impact, status, tags, source report
- Bulk actions (tag, status change)
- Detail view with linked report context
- Analytics: opportunities by category, trends over time

## Technical Details

### Backend
- **Framework:** FastAPI
- **ORM:** SQLAlchemy 2.0 (async)
- **Migrations:** Alembic
- **Task queue:** Celery + Redis
- **Real-time:** Server-Sent Events (SSE)
- **API versioning:** URL prefix (`/api/v1/`)
- **API docs:** Auto-generated OpenAPI/Swagger
- **Testing:** pytest

### Frontend
- **Framework:** React 18 + TypeScript
- **Build:** Vite
- **Styling:** Tailwind CSS
- **Data fetching:** TanStack Query (React Query)
- **Routing:** React Router
- **Charts:** Recharts
- **API client:** Auto-generated from OpenAPI spec
- **Testing:** Vitest

### Infrastructure
- **Database:** PostgreSQL
- **Message broker:** Redis
- **Containerization:** Docker + docker-compose
- **Backend compose:** Postgres, Redis, FastAPI, Celery worker
- **Frontend:** Standalone, deployable to any static host

### Error Handling
- Gemini API failures: retry with exponential backoff (Celery built-in)
- Failed jobs: marked as `failed` with error details, user can retry
- SSE drops: frontend auto-reconnects and fetches current state

## Project Structure

```
research-report/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── api/
│   │   │   ├── v1/
│   │   │   │   ├── research.py
│   │   │   │   ├── reports.py
│   │   │   │   └── opportunities.py
│   │   │   └── router.py
│   │   ├── services/
│   │   │   ├── gemini.py
│   │   │   ├── report_generator.py
│   │   │   └── opportunity_extractor.py
│   │   ├── tasks/
│   │   │   └── research.py
│   │   └── db.py
│   ├── alembic/
│   ├── tests/
│   ├── pyproject.toml
│   ├── Dockerfile
│   └── docker-compose.yml
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   └── App.tsx
│   ├── package.json
│   ├── Dockerfile
│   └── .env
└── docs/
    └── plans/
```
