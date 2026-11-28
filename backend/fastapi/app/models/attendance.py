from typing import Optional
from datetime import datetime, timezone
from sqlmodel import SQLModel, Field


class AttendanceCourse(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    course_name: str
    course_code: str
    slot: str = ""
    course_type: str = "Theory"
    initial_attended: int = 0
    initial_total: int = 0
    target: int = 75
    source: str = "manual"


class AttendanceEntry(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    course_id: int = Field(
        foreign_key="attendancecourse.id",
        index=True
    )
    date: str
    status: str
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
