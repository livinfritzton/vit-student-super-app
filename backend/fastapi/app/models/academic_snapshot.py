
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import UniqueConstraint
from sqlmodel import SQLModel, Field


class StudentAcademicSnapshot(SQLModel, table=True):

    __tablename__ = "student_academic_snapshots"

    __table_args__ = (
        UniqueConstraint(
            "student_id",
            "semester_id",
            "source",
            name="uq_student_semester_source"
        ),
    )

    id: Optional[int] = Field(
        default=None,
        primary_key=True
    )

    student_id: str = Field(
        foreign_key="student_profiles.id",
        index=True
    )

    semester_id: str = Field(index=True)

    source: str

    payload_json: str

    revision: int = Field(default=1)

    synced_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
