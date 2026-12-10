from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from app.database import get_session
from app.models.student_attendance import (
    StudentAttendanceCourse as AttendanceCourse,
    StudentAttendanceEntry as AttendanceEntry,
)
from app.models.student import StudentProfile
from app.routers.auth import get_current_student
from app.schemas.attendance import (
    CourseCreate,
    AttendanceCreate,
    TargetUpdate
)

router = APIRouter(
    prefix="/attendance",
    tags=["Attendance"]
)


def find_course(course_id, session, student_id):
    course = session.get(AttendanceCourse, course_id)

    if not course or course.student_id != student_id:
        raise HTTPException(404, "Course not found")

    return course


def get_entries(course_id, session):
    return session.exec(
        select(AttendanceEntry)
        .where(AttendanceEntry.course_id == course_id)
        .order_by(AttendanceEntry.date.desc(), AttendanceEntry.id.desc())
    ).all()


def calculate(course, session):
    entries = get_entries(course.id, session)

    present = sum(e.status == "present" for e in entries)
    absent = sum(e.status == "absent" for e in entries)

    attended = course.initial_attended + present
    total = course.initial_total + present + absent
    target = course.target

    percentage = round(attended * 100 / total, 2) if total else None

    can_miss = max(
        0, (100 * attended - target * total) // target
    )

    deficit = target * total - 100 * attended

    if deficit <= 0:
        must_attend = 0
    elif target == 100:
        must_attend = None
    else:
        divisor = 100 - target
        must_attend = (deficit + divisor - 1) // divisor

    return {
        **course.model_dump(),
        "attended": attended,
        "total": total,
        "absent": total - attended,
        "percentage": percentage,
        "can_miss": can_miss,
        "must_attend": must_attend,
        "meets_target": (
            100 * attended >= target * total if total else None
        )
    }


@router.get("/courses")
def list_courses(
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    courses = session.exec(
        select(AttendanceCourse).where(
            AttendanceCourse.student_id == student.id
        )
    ).all()

    return [calculate(c, session) for c in courses]


@router.post("/courses", status_code=201)
def create_course(
    data: CourseCreate,
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    course = AttendanceCourse(**data.model_dump(), student_id=student.id)

    session.add(course)
    session.commit()
    session.refresh(course)

    return calculate(course, session)


@router.get("/courses/{course_id}")
def course_details(
    course_id: int,
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    course = find_course(course_id, session, student.id)
    return calculate(course, session)


@router.patch("/courses/{course_id}/target")
def update_target(
    course_id: int,
    data: TargetUpdate,
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    course = find_course(course_id, session, student.id)
    course.target = data.target

    session.add(course)
    session.commit()
    session.refresh(course)

    return calculate(course, session)


@router.post("/courses/{course_id}/mark")
def mark_attendance(
    course_id: int,
    data: AttendanceCreate,
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    course = find_course(course_id, session, student.id)

    entry = AttendanceEntry(
        course_id=course_id,
        date=data.date.isoformat(),
        status=data.status
    )

    session.add(entry)
    session.commit()

    return calculate(course, session)


@router.get("/courses/{course_id}/history")
def attendance_history(
    course_id: int,
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    find_course(course_id, session, student.id)
    return get_entries(course_id, session)


@router.delete("/entries/{entry_id}")
def delete_entry(
    entry_id: int,
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    entry = session.get(AttendanceEntry, entry_id)

    if not entry:
        raise HTTPException(404, "Entry not found")

    course = find_course(entry.course_id, session, student.id)

    session.delete(entry)
    session.commit()

    return calculate(course, session)


@router.delete("/courses/{course_id}")
def delete_course(
    course_id: int,
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    course = find_course(course_id, session, student.id)

    for entry in get_entries(course_id, session):
        session.delete(entry)

    session.delete(course)
    session.commit()

    return {"message": "Course deleted successfully"}
