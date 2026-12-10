from sqlmodel import SQLModel, Field


class StudentGradeProfile(SQLModel, table=True):
    __tablename__ = "student_grade_profiles"

    student_id: str = Field(
        foreign_key="student_profiles.id",
        primary_key=True,
    )

    records_json: str = "[]"
    revision: int = 0


class StudentMarksProfile(SQLModel, table=True):
    __tablename__ = "student_marks_profiles"

    student_id: str = Field(
        foreign_key="student_profiles.id",
        primary_key=True,
    )

    records_json: str = "[]"
    revision: int = 0


class StudentExamProfile(SQLModel, table=True):
    __tablename__ = "student_exam_profiles"

    student_id: str = Field(
        foreign_key="student_profiles.id",
        primary_key=True,
    )

    records_json: str = "[]"
    revision: int = 0
