import os
import secrets
import time

from threading import Lock

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from sqlmodel import Session, select

from app.database import get_session
from app.models.student import (
    StudentProfile,
    BusAssignment,
    HostelAssignment,
)


router = APIRouter(prefix="/auth", tags=["Authentication"])

security = HTTPBearer(auto_error=False)

SESSION_TTL = 8 * 60 * 60
DEMO_PASSWORD = "VitDemo@123"

sessions = {}
session_lock = Lock()


class LoginRequest(BaseModel):
    registration_number: str
    password: str


def require_demo_mode():
    if os.getenv("VITSS_DEMO_AUTH", "0") != "1":
        raise HTTPException(
            status_code=403,
            detail="Demo authentication is disabled"
        )


def profile_response(student, db):
    bus = db.get(BusAssignment, student.id)
    hostel = db.get(HostelAssignment, student.id)

    return {
        "id": student.id,
        "registration_number": student.registration_number,
        "name": student.name,
        "programme": student.programme,
        "branch_code": student.branch_code,
        "school": student.school,
        "campus": student.campus,
        "admission_year": student.admission_year,
        "year": student.year,
        "semester": student.semester,
        "student_type": student.student_type,
        "is_demo": student.is_demo,
        "bus_assignment": bus.model_dump() if bus else None,
        "hostel_assignment": hostel.model_dump() if hostel else None,
    }


def get_current_student(
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
    db: Session = Depends(get_session),
):
    require_demo_mode()

    if not credentials:
        raise HTTPException(
            status_code=401,
            detail="Authentication required"
        )

    token = credentials.credentials

    with session_lock:
        record = sessions.get(token)

        if record and record["expires_at"] <= time.time():
            sessions.pop(token, None)
            record = None

    if not record:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired session"
        )

    student = db.get(StudentProfile, record["student_id"])

    if not student or not student.is_active or not student.is_demo:
        raise HTTPException(
            status_code=401,
            detail="Account unavailable"
        )

    return student


@router.get("/demo/accounts")
def get_demo_accounts(db: Session = Depends(get_session)):
    require_demo_mode()

    students = db.exec(
        select(StudentProfile).where(
            StudentProfile.is_demo == True,
            StudentProfile.is_active == True,
        ).order_by(StudentProfile.registration_number)
    ).all()

    return [
        {
            "registration_number": s.registration_number,
            "name": s.name,
            "branch_code": s.branch_code,
            "year": s.year,
            "student_type": s.student_type,
        }
        for s in students
    ]


@router.post("/demo/login")
def login(data: LoginRequest, db: Session = Depends(get_session)):
    require_demo_mode()

    reg = data.registration_number.strip().upper()

    student = db.exec(
        select(StudentProfile).where(
            StudentProfile.registration_number == reg,
            StudentProfile.is_demo == True,
            StudentProfile.is_active == True,
        )
    ).first()

    if not student or not secrets.compare_digest(
        data.password.encode("utf-8"),
        DEMO_PASSWORD.encode("utf-8"),
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid registration number or password"
        )

    token = secrets.token_urlsafe(32)
    now = time.time()

    with session_lock:
        expired = [
            key for key, value in sessions.items()
            if value["expires_at"] <= now
        ]

        for key in expired:
            sessions.pop(key, None)

        sessions[token] = {
            "student_id": student.id,
            "expires_at": now + SESSION_TTL,
        }

    return {
        "access_token": token,
        "token_type": "bearer",
        "expires_in": SESSION_TTL,
        "student": profile_response(student, db),
    }


@router.get("/me")
def me(
    student: StudentProfile = Depends(get_current_student),
    db: Session = Depends(get_session),
):
    return profile_response(student, db)


@router.post("/logout")
def logout(
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
):
    require_demo_mode()

    if credentials:
        with session_lock:
            sessions.pop(credentials.credentials, None)

    return {"message": "Logged out successfully"}