from sqlmodel import SQLModel, Field


class StudentTimetableProfile(SQLModel, table=True):
    __tablename__ = "student_timetable_profiles"

    student_id: str = Field(
        foreign_key="student_profiles.id",
        primary_key=True
    )

    courses_json: str = "[]"
    revision: int = 0