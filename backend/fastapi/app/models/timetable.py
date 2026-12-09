from sqlmodel import SQLModel, Field


class TimetableProfile(SQLModel, table=True):
    id: int = Field(default=1, primary_key=True)
    courses_json: str = "[]"
    revision: int = 0
