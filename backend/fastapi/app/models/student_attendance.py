from typing import Optional
from datetime import datetime, timezone
from sqlmodel import SQLModel, Field


class StudentAttendanceCourse(SQLModel, table=True):
    __tablename__ = "student_attendance_courses"

    id: Optional[int] = Field(default=None, primary_key=True)

    student_id: str = Field(
        foreign_key="student_profiles.id",
        index=True
    )

    course_name: str
    course_code: str
    slot: str = ""
    course_type: str = "Theory"
    initial_attended: int = 0
    initial_total: int = 0
    target: int = 75
    source: str = "manual"


class StudentAttendanceEntry(SQLModel, table=True):
    __tablename__ = "student_attendance_entries"

    id: Optional[int] = Field(default=None, primary_key=True)

    course_id: int = Field(
        foreign_key="student_attendance_courses.id",
        index=True
    )

    date: str
    status: str

    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )