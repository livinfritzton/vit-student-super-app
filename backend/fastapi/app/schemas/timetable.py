from typing import Literal, Optional
from pydantic import BaseModel, Field


class TimetableCourse(BaseModel):
    id: str = Field(min_length=1, max_length=100)
    groupId: Optional[str] = Field(default=None, max_length=100)
    name: str = Field(min_length=1, max_length=200)
    code: str = Field(max_length=50)
    faculty: str = Field(max_length=200)
    room: str = Field(max_length=100)
    type: Literal["Theory", "Lab"]
    credits: Optional[float] = Field(default=None, ge=0, le=30)
    slots: list[str] = Field(min_length=1, max_length=60)
    color: str = Field(pattern=r"^#[0-9A-Fa-f]{6}$")


class TimetableUpdate(BaseModel):
    courses: list[TimetableCourse] = Field(max_length=100)
    revision: int = Field(ge=0)
