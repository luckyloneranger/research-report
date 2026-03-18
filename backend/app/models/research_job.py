import enum
import uuid
from datetime import datetime

from sqlalchemy import JSON, DateTime, Enum, Text, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class ResearchJobStatus(str, enum.Enum):
    pending = "pending"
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
    research_plan: Mapped[dict | None] = mapped_column(
        JSONB().with_variant(JSON, "sqlite"), nullable=True
    )
    raw_research: Mapped[dict | None] = mapped_column(
        JSONB().with_variant(JSON, "sqlite"), nullable=True
    )
    celery_task_id: Mapped[str | None] = mapped_column(Text, nullable=True)
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    report: Mapped["Report"] = relationship(back_populates="research_job")

    @property
    def report_id(self) -> uuid.UUID | None:
        if self.report:
            return self.report.id
        return None
