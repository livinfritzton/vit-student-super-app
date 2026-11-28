from datetime import date
from typing import Literal
from pydantic import BaseModel, Field, model_validator


class CourseCreate(BaseModel):
    course_name: str = Field(min_length=1, max_length=150)
    course_code: str = Field(min_length=1, max_length=30)
    slot: str = ""
    course_type: Literal["Theory", "Lab"] = "Theory"
    initial_attended: int = Field(default=0, ge=0)
    initial_total: int = Field(default=0, ge=0)
    target: int = Field(default=75, ge=1, le=100)

    @model_validator(mode="after")
    def validate_attendance(self):
        if self.initial_attended > self.initial_total:
            raise ValueError(
                "Attended classes cannot exceed total classes"
            )
        return self


class AttendanceCreate(BaseModel):
    date: date
    status: Literal["present", "absent", "cancelled"]


class TargetUpdate(BaseModel):
    target: int = Field(ge=1, le=100)
