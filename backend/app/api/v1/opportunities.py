from enum import Enum
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.models.opportunity import Opportunity, OpportunityStatus
from app.schemas.opportunity import (
    BulkUpdateRequest,
    OpportunityCreate,
    OpportunityResponse,
    OpportunityUpdate,
)

router = APIRouter(prefix="/opportunities", tags=["opportunities"])


class SortByOpportunity(str, Enum):
    title = "title"
    confidence = "confidence"
    impact = "impact"
    created_at = "created_at"


class SortOrder(str, Enum):
    asc = "asc"
    desc = "desc"


@router.get("/", response_model=list[OpportunityResponse])
async def list_opportunities(
    limit: int = 50,
    offset: int = 0,
    search: str | None = None,
    status: str | None = None,
    category: str | None = None,
    impact: str | None = None,
    report_id: UUID | None = None,
    sort_by: SortByOpportunity = SortByOpportunity.created_at,
    sort_order: SortOrder = SortOrder.desc,
    response: Response = None,
    db: AsyncSession = Depends(get_db),
):
    # Build filter conditions
    filters = []
    if search:
        filters.append(
            or_(
                Opportunity.title.ilike(f"%{search}%"),
                Opportunity.description.ilike(f"%{search}%"),
            )
        )
    if status:
        filters.append(Opportunity.status == status)
    if category:
        filters.append(Opportunity.category == category)
    if impact:
        filters.append(Opportunity.impact == impact)
    if report_id:
        filters.append(Opportunity.report_id == report_id)

    # Count query
    count_q = select(func.count()).select_from(Opportunity)
    for f in filters:
        count_q = count_q.where(f)
    count_result = await db.execute(count_q)
    total = count_result.scalar()

    # Data query
    column = getattr(Opportunity, sort_by.value)
    order = column.asc() if sort_order == SortOrder.asc else column.desc()
    query = select(Opportunity).order_by(order)
    for f in filters:
        query = query.where(f)
    query = query.limit(limit).offset(offset)

    result = await db.execute(query)

    response.headers["X-Total-Count"] = str(total)
    return result.scalars().all()


@router.post("/", response_model=OpportunityResponse, status_code=201)
async def create_opportunity(
    data: OpportunityCreate,
    db: AsyncSession = Depends(get_db),
):
    opp = Opportunity(
        report_id=data.report_id,
        title=data.title,
        description=data.description,
        category=data.category,
        confidence=data.confidence,
        impact=data.impact,
        tags=data.tags,
    )
    db.add(opp)
    await db.commit()
    await db.refresh(opp)
    return opp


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


@router.delete("/{opp_id}", status_code=204)
async def delete_opportunity(
    opp_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    opp = await db.get(Opportunity, opp_id)
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    await db.delete(opp)
    await db.commit()


@router.post("/bulk-update")
async def bulk_update_opportunities(
    data: BulkUpdateRequest,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Opportunity).where(Opportunity.id.in_(data.opp_ids))
    )
    opps = result.scalars().all()

    update_fields = {}
    if data.status is not None:
        update_fields["status"] = data.status
    if data.impact is not None:
        update_fields["impact"] = data.impact
    if data.tags is not None:
        update_fields["tags"] = data.tags

    for opp in opps:
        for field, value in update_fields.items():
            setattr(opp, field, value)

    await db.commit()
    return {"updated": len(opps)}
