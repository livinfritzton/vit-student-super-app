from typing import Optional, Any

from sqlalchemy import Column, JSON
from sqlmodel import SQLModel, Field


class CampusRecord(SQLModel, table=True):
    __tablename__ = "campus_records"

    id: Optional[int] = Field(default=None, primary_key=True)

    record_id: str = Field(
        index=True,
        unique=True
    )

    name: str = Field(index=True)
    category: Optional[str] = Field(default=None, index=True)

    description: Optional[str] = None
    location: Optional[str] = None

    opening_hours: Any = Field(
        default=None,
        sa_column=Column(JSON, nullable=True)
    )

    contact: Any = Field(
        default=None,
        sa_column=Column(JSON, nullable=True)
    )

    verification_status: Optional[str] = None

    source: Any = Field(
        default=None,
        sa_column=Column(JSON, nullable=True)
    )

    raw_record: dict = Field(
        sa_column=Column(JSON, nullable=False)
    )


class CampusTimingUpdate(SQLModel, table=True):
    __tablename__ = "campus_timing_updates"

    id: Optional[int] = Field(default=None, primary_key=True)

    timing_id: str = Field(
        index=True,
        unique=True
    )

    raw_update: dict = Field(
        sa_column=Column(JSON, nullable=False)
    )