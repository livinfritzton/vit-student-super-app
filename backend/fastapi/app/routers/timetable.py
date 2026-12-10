import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import update
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session

from app.database import get_session
from app.models.student_timetable import StudentTimetableProfile as TimetableProfile
from app.models.student import StudentProfile
from app.routers.auth import get_current_student
from app.schemas.timetable import TimetableUpdate


router = APIRouter(
    prefix="/timetable",
    tags=["Timetable"],
)


@router.get("/")
def read_timetable(
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    profile = session.get(TimetableProfile, student.id)

    if profile is None:
        return {
            "configured": False,
            "revision": 0,
            "courses": [],
        }

    return {
        "configured": True,
        "revision": profile.revision,
        "courses": json.loads(profile.courses_json),
    }


@router.put("/")
def save_timetable(
    data: TimetableUpdate,
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    courses = [
        course.model_dump(exclude_none=True)
        for course in data.courses
    ]

    ids = [course["id"] for course in courses]

    if len(ids) != len(set(ids)):
        raise HTTPException(
            status_code=422,
            detail="Duplicate course IDs.",
        )

    payload = json.dumps(courses, ensure_ascii=False)

    profile = session.get(TimetableProfile, student.id)

    if profile is None:
        if data.revision != 0:
            raise HTTPException(
                status_code=409,
                detail="Timetable changed. Refresh and try again.",
            )

        session.add(
            TimetableProfile(
                student_id=student.id,
                courses_json=payload,
                revision=1,
            )
        )

        try:
            session.commit()
        except IntegrityError:
            session.rollback()
            raise HTTPException(
                status_code=409,
                detail="Timetable changed. Refresh and try again.",
            )

        revision = 1

    else:
        result = session.execute(
            update(TimetableProfile)
            .where(
                TimetableProfile.student_id == student.id,
                TimetableProfile.revision == data.revision,
            )
            .values(
                courses_json=payload,
                revision=data.revision + 1,
            )
        )

        if result.rowcount != 1:
            session.rollback()
            raise HTTPException(
                status_code=409,
                detail="Timetable changed. Refresh and try again.",
            )

        session.commit()
        revision = data.revision + 1

    return {
        "configured": True,
        "revision": revision,
        "courses": courses,
    }
