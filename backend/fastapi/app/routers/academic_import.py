from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlmodel import Session

from app.database import get_session
from app.routers.auth import get_current_student
from app.academic.html_import import import_attendance_html
from app.academic.marks_html import parse_marks_html
from app.academic.grades_html import parse_grades_html
from app.academic.schemas import AcademicSnapshot
from app.academic.repository import AcademicRepository
from app.academic.errors import AcademicError

router = APIRouter(prefix="/academic", tags=["Academic Import"])


class AcademicHTMLRequest(BaseModel):
    semester_id: str = Field(min_length=1, max_length=40)
    html: str = Field(min_length=1, max_length=2_000_000)


@router.post("/import-attendance-html")
def import_html(body: AcademicHTMLRequest, student=Depends(get_current_student),
                session: Session = Depends(get_session)):
    try:
        snapshot = import_attendance_html(body.html, body.semester_id)
        repository = AcademicRepository(session)
        previous = repository.load(student.id, body.semester_id, "student_import")
        if previous is not None:
            snapshot = previous.model_copy(update={
                "attendance": snapshot.attendance,
                "registered_courses": snapshot.registered_courses,
                "synced_at": snapshot.synced_at,
            })
        record = repository.save(student.id, snapshot)
        return {"message": "Attendance imported successfully",
                "revision": record.revision, "courses_imported": len(snapshot.attendance)}
    except AcademicError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/import-marks-html")
def import_marks(body: AcademicHTMLRequest, student=Depends(get_current_student),
                 session: Session = Depends(get_session)):
    try:
        marks = parse_marks_html(body.html)
        repository = AcademicRepository(session)
        previous = repository.load(student.id, body.semester_id, "student_import")
        if previous is None:
            snapshot = AcademicSnapshot(semester_id=body.semester_id,
                                        source="student_import", marks=marks)
        else:
            snapshot = previous.model_copy(update={
                "marks": marks, "synced_at": datetime.now(timezone.utc),
            })
        record = repository.save(student.id, snapshot)
        return {"message": "Marks imported successfully", "revision": record.revision,
                "courses_imported": len(snapshot.marks),
                "assessments_imported": sum(len(c.assessments) for c in snapshot.marks)}
    except AcademicError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/import-grades-html")
def import_grades(body: AcademicHTMLRequest, student=Depends(get_current_student),
                  session: Session = Depends(get_session)):
    semester = body.semester_id.strip()
    if not semester:
        raise HTTPException(status_code=422, detail="Semester ID required")
    try:
        incoming = parse_grades_html(body.html)
        repository = AcademicRepository(session)
        previous = repository.load(student.id, semester, "student_import")
        if previous is None:
            previous = AcademicSnapshot(semester_id=semester, source="student_import")
        merged = {g.course_code.strip().casefold(): g for g in previous.grades}
        for grade in incoming:
            merged[grade.course_code.strip().casefold()] = grade
        grades = list(merged.values())
        snapshot = previous.model_copy(update={
            "grades": grades, "synced_at": datetime.now(timezone.utc),
        })
        record = repository.save(student.id, snapshot)
        return {
            "message": "Grades imported successfully",
            "courses_imported": len(incoming),
            "total_courses": len(grades),
            "total_credits": sum(g.credits for g in grades),
            "revision": record.revision,
        }
    except AcademicError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
