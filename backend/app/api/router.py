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
