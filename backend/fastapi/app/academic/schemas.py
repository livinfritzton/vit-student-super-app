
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

class RegisteredCourse(AcademicCourse):
    credits: float | None = Field(default=None, ge=0)
    venue: str = ""
    category: str = ""


class TimetableEntry(BaseModel):
    course: AcademicCourse
    day: str
    start_time: str
    end_time: str
    venue: str = ""


class AssessmentMark(BaseModel):
    title: str
    maximum_mark: float = Field(ge=0)
    scored_mark: float | None = Field(default=None, ge=0)
    weightage_percent: float | None = Field(
        default=None, ge=0, le=100
    )
    status: str = ""


class CourseMarks(BaseModel):
    course: AcademicCourse
    assessments: list[AssessmentMark] = Field(
        default_factory=list
    )


class CourseGrade(BaseModel):
    course_code: str
    course_name: str
    credits: float = Field(ge=0)
    grade: str


class CGPASnapshot(BaseModel):
    cgpa: float | None = Field(
        default=None, ge=0, le=10
    )
    credits_earned: float | None = Field(
        default=None, ge=0
    )
    credits_registered: float | None = Field(
        default=None, ge=0
    )


class ExamSnapshot(BaseModel):
    course_code: str
    course_name: str
    class_id: str = ""
    exam_type: str = ""
    exam_date: str
    exam_time: str = ""
    reporting_time: str = ""
    venue: str = ""
    seat_number: str = ""
    slot: str = ""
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
    registered_courses: list[RegisteredCourse] = Field(
        default_factory=list
    )

    timetable: list[TimetableEntry] = Field(
        default_factory=list
    )

    marks: list[CourseMarks] = Field(
        default_factory=list
    )

    grades: list[CourseGrade] = Field(
        default_factory=list
    )

    cgpa: CGPASnapshot | None = None

    examinations: list[ExamSnapshot] = Field(
        default_factory=list
    )
