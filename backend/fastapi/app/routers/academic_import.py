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


from app.academic.schemas import TimetableEntry, AcademicCourse
from app.academic.timetable_html import parse_timetable_html
import re


@router.post("/import-timetable-html")
def import_timetable(body: AcademicHTMLRequest, student=Depends(get_current_student),
                     session: Session = Depends(get_session)):
    key = body.semester_id.strip().upper()
    if not re.fullmatch(r"CH[0-9]{8}", key):
        raise HTTPException(422, "Expected a Chennai semester ID such as CH20262705")
    try:
        data = parse_timetable_html(body.html)
        ids = [c["class_id"] for c in data["courses"]]
        if not all(i.startswith(key) and i[len(key):].isdigit() for i in ids):
            raise HTTPException(422, "Class IDs do not match the selected semester")
        if len(ids) != len(set(ids)):
            raise ValueError("Duplicate registration")
        entries = []
        for row in data["sessions"]:
            entry = TimetableEntry(course=AcademicCourse.model_validate(row),
                day=row["day"], start_time=row["start_time"],
                end_time=row["end_time"], venue=row["venue"])
            if entries and entries[-1].day == entry.day and entries[-1].end_time > entry.start_time:
                raise ValueError("Overlapping sessions")
            entries.append(entry)
    except (ValueError, IndexError, KeyError, TypeError) as exc:
        raise HTTPException(422, "Invalid, incomplete or conflicting timetable export") from exc
    repo = AcademicRepository(session)
    previous = repo.load(student.id, key, "student_import")
    if previous is None:
        previous = AcademicSnapshot(semester_id=key, source="student_import")
    changed = previous.timetable != entries
    if changed:
        updated = previous.model_copy(update={"timetable": entries,
            "synced_at": datetime.now(timezone.utc)})
        record = repo.save(student.id, updated)
    else:
        record = repo.get(student.id, key, "student_import")
    return {"semester_id": key, "revision": record.revision, "saved": changed,
            "courses_imported": len({e.course.class_id for e in entries}),
            "registrations_detected": len(ids), "sessions_imported": len(entries)}
