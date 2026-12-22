from dataclasses import asdict
from datetime import datetime, timezone
import json
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlmodel import SQLModel, Session
from sqlalchemy.dialects.sqlite import insert
from app.database import get_session
from app.routers.auth import get_current_student
from app.academic.repository import AcademicRepository
from app.academic.cgpa_html import parse_cgpa_html
from app.academic.errors import AcademicError
from app.academic.provisional_sgpa import calculate_provisional_sgpa
from sqlmodel import Field as DBField

router = APIRouter(prefix="/academic", tags=["Academic GPA"])


class ImportedCumulative(SQLModel, table=True):
    __tablename__ = "academic_imported_cumulative"
    student_id: str = DBField(primary_key=True, foreign_key="student_profiles.id")
    payload: str
    revision: int


class SummaryRequest(BaseModel):
    html: str = Field(min_length=1, max_length=2000000)


def summary(session, key):
    row = session.get(ImportedCumulative, key, populate_existing=True)
    if row is None:
        return {"status": "not_imported", "cgpa": None, "revision": 0,
                "grade_counts": None, "credits_registered": None,
                "credits_earned": None, "synced_at": None}
    return {**json.loads(row.payload), "revision": row.revision}


@router.get("/cgpa")
def cumulative(student=Depends(get_current_student), session: Session = Depends(get_session)):
    return summary(session, student.id)


@router.post("/import-cgpa-html")
def upload(body: SummaryRequest, student=Depends(get_current_student),
           session: Session = Depends(get_session)):
    try:
        report = parse_cgpa_html(body.html)
    except AcademicError as exc:
        raise HTTPException(422, str(exc)) from exc
    pending = report.awaiting_publication
    payload = json.dumps({**asdict(report),
                          "status": "awaiting_publication" if pending else "published",
                          "synced_at": datetime.now(timezone.utc).isoformat()})
    table = ImportedCumulative.__table__
    stmt = insert(table).values(student_id=student.id, payload=payload, revision=1)
    if pending:
        stmt = stmt.on_conflict_do_nothing(index_elements=["student_id"])
    else:
        stmt = stmt.on_conflict_do_update(index_elements=["student_id"],
            set_={"payload": payload, "revision": table.c.revision + 1})
    try:
        changed = session.execute(stmt).rowcount
        session.commit()
    except Exception:
        session.rollback()
        raise
    return {**summary(session, student.id), "saved": changed == 1}


@router.get("/sgpa")
def semester_gpa(semester_id: str, student=Depends(get_current_student),
                 session: Session = Depends(get_session)):
    key = semester_id.strip()
    if not key:
        raise HTTPException(422, "Semester ID required")
    snapshot = AcademicRepository(session).load(student.id, key, "student_import")
    if snapshot is None:
        raise HTTPException(404, "Semester not imported")
    try:
        result = calculate_provisional_sgpa(snapshot.grades)
    except (ValueError, ArithmeticError) as exc:
        raise HTTPException(422, "Invalid stored grades") from exc
    return {"semester_id": key, "published_courses": len(snapshot.grades), **result}
