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
