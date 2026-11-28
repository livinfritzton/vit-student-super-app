from typing import Literal
from pydantic import BaseModel, Field, model_validator


class CGPAProfileUpdate(BaseModel):
    current_cgpa: float = Field(ge=0, le=10)
    completed_credits: int = Field(ge=0)
    target_cgpa: float = Field(default=9.0, ge=0, le=10)

    @model_validator(mode="after")
    def validate_credits(self):
        if self.completed_credits == 0 and self.current_cgpa != 0:
            raise ValueError("CGPA must be zero when completed credits are zero")
        return self


class SubjectInput(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    credits: int = Field(gt=0)
    grade: Literal["S", "A", "B", "C", "D", "E", "F"]


class SGPACalculate(BaseModel):
    subjects: list[SubjectInput] = Field(min_length=1)


class CGPAPredict(BaseModel):
    upcoming_credits: int = Field(gt=0)
    expected_sgpa: float = Field(ge=0, le=10)
    target_cgpa: float = Field(ge=0, le=10)
