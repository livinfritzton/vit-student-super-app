from datetime import datetime, timezone
from uuid import uuid4

from sqlmodel import SQLModel, Field
from sqlalchemy import CheckConstraint


class StudentProfile(SQLModel, table=True):
    __tablename__ = "student_profiles"

    __table_args__ = (
        CheckConstraint("year BETWEEN 1 AND 4"),
        CheckConstraint("semester BETWEEN 1 AND 8"),
        CheckConstraint(
            "student_type IN ('college_bus', 'hosteller', 'own_transport')"
        ),
    )

    id: str = Field(
        default_factory=lambda: str(uuid4()),
        primary_key=True
    )

    registration_number: str = Field(
        unique=True,
        index=True
    )

    name: str
    programme: str
    branch_code: str
    school: str
    campus: str = "VIT Chennai"

    admission_year: int
    year: int
    semester: int
    student_type: str

    is_demo: bool = True
    is_active: bool = True

    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )


class BusAssignment(SQLModel, table=True):
    __tablename__ = "student_bus_assignments"

    student_id: str = Field(
        foreign_key="student_profiles.id",
        primary_key=True
    )

    route_number: int
    boarding_point: str | None = None
    pickup_time: str | None = None
    dispersal_time: str | None = None


class HostelAssignment(SQLModel, table=True):
    __tablename__ = "student_hostel_assignments"

    student_id: str = Field(
        foreign_key="student_profiles.id",
        primary_key=True
    )

    hostel_block: str
    room_number: str | None = None
    room_type: str | None = None
    floor: int | None = None
    mess_type: str | None = None