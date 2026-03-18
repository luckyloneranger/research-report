from enum import Enum
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.models.report import Report
from app.schemas.report import ReportResponse, ReportUpdate

router = APIRouter(prefix="/reports", tags=["reports"])


class SortByReport(str, Enum):
    title = "title"
    created_at = "created_at"


class SortOrder(str, Enum):
    asc = "asc"
    desc = "desc"


@router.get("/", response_model=list[ReportResponse])
async def list_reports(
    limit: int = 50,
    offset: int = 0,
    search: str | None = None,
    status: str | None = None,
    sort_by: SortByReport = SortByReport.created_at,
    sort_order: SortOrder = SortOrder.desc,
    response: Response = None,
    db: AsyncSession = Depends(get_db),
):
    # Count query
    count_q = select(func.count()).select_from(Report)
    if search:
        count_q = count_q.where(Report.title.ilike(f"%{search}%"))
    if status:
        count_q = count_q.where(Report.status == status)
    count_result = await db.execute(count_q)
    total = count_result.scalar()

    # Data query
    column = getattr(Report, sort_by.value)
    order = column.asc() if sort_order == SortOrder.asc else column.desc()
    query = select(Report).order_by(order)
    if search:
        query = query.where(Report.title.ilike(f"%{search}%"))
    if status:
        query = query.where(Report.status == status)
    query = query.limit(limit).offset(offset)

    result = await db.execute(query)

    response.headers["X-Total-Count"] = str(total)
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


@router.delete("/{report_id}", status_code=204)
async def delete_report(
    report_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    report = await db.get(Report, report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    await db.delete(report)
    await db.commit()


@router.get("/{report_id}/export")
async def export_report(
    report_id: UUID,
    format: str = "md",
    db: AsyncSession = Depends(get_db),
):
    report = await db.get(Report, report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    if format == "md":
        md = f"# {report.title}\n\n"
        if report.summary:
            md += f"> {report.summary}\n\n"
        for section in (report.content or {}).get("sections", []):
            md += f"## {section['heading']}\n\n{section['content']}\n\n"
        sources = (report.content or {}).get("sources", [])
        if sources:
            md += "## Sources\n\n"
            for s in sources:
                md += f"- {s}\n"
        return Response(
            content=md,
            media_type="text/markdown",
            headers={
                "Content-Disposition": f'attachment; filename="{report.title}.md"'
            },
        )
    raise HTTPException(status_code=400, detail="Unsupported format. Use 'md'.")
