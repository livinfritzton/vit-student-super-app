from typing import Optional
from sqlmodel import SQLModel, Field


class CGPAProfile(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    current_cgpa: float = 0.0
    completed_credits: int = 0
    target_cgpa: float = 9.0
