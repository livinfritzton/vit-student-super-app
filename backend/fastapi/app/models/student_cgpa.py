from sqlmodel import SQLModel, Field


class StudentCGPAProfile(SQLModel, table=True):
    __tablename__ = "student_cgpa_profiles"

    student_id: str = Field(
        foreign_key="student_profiles.id",
        primary_key=True
    )

    current_cgpa: float = 0.0
    completed_credits: int = 0
    target_cgpa: float = 9.0