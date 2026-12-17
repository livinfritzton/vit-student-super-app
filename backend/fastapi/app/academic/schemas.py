
from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, Field, model_validator


class AcademicCourse(BaseModel):
    course_code: str = Field(min_length=1)
    course_name: str = Field(min_length=1)
    course_type: str
    slot: str = ""
    class_id: str = Field(min_length=1)
    faculty_name: str = ""


class AttendanceSnapshot(BaseModel):
    course: AcademicCourse
    attended: int = Field(ge=0)
    total: int = Field(ge=0)

    @model_validator(mode="after")
    def validate_attendance(self):
        if self.attended > self.total:
            raise ValueError(
                "Attended classes cannot exceed total classes"
            )
        return self

    @property
    def percentage(self) -> float | None:
        if self.total == 0:
            return None

        return round(self.attended * 100 / self.total, 2)


class AcademicSnapshot(BaseModel):
    semester_id: str = Field(min_length=1)

    source: Literal[
        "demo",
        "student_import",
        "vtop"
    ]

    synced_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    attendance: list[AttendanceSnapshot] = Field(
        default_factory=list
    )
