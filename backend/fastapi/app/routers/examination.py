import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import update
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session

from app.database import get_session
from app.models.student import StudentProfile

from app.models.student_examination import (
    StudentGradeProfile,
    StudentMarksProfile,
    StudentExamProfile,
)

from app.routers.auth import get_current_student

from app.schemas.examination import (
    GradeUpdate,
    MarksUpdate,
    ExamUpdate,
)

router = APIRouter(
    prefix="/examination",
    tags=["Examination"],
)


def read_collection(model, session, student):
    profile = session.get(model, student.id)

    if profile is None:
        return {
            "configured": False,
            "revision": 0,
            "records": [],
        }

    return {
        "configured": True,
        "revision": profile.revision,
        "records": json.loads(profile.records_json),
    }


def conflict():
    return HTTPException(
        status_code=409,
        detail="Records changed. Refresh and try again.",
    )


def save_collection(model, data, session, student):
    records = [
        record.model_dump(mode="json")
        for record in data.records
    ]

    payload = json.dumps(
        records,
        ensure_ascii=False,
        allow_nan=False,
    )

    profile = session.get(model, student.id)

    if profile is None:
        if data.revision != 0:
            raise conflict()

        session.add(
            model(
                student_id=student.id,
                records_json=payload,
                revision=1,
            )
        )

        try:
            session.commit()
        except IntegrityError:
            session.rollback()
            raise conflict()

        revision = 1

    else:
        result = session.execute(
            update(model)
            .where(
                model.student_id == student.id,
                model.revision == data.revision,
            )
            .values(
                records_json=payload,
                revision=data.revision + 1,
            )
        )

        if result.rowcount != 1:
            session.rollback()
            raise conflict()

        session.commit()
        revision = data.revision + 1

    return {
        "configured": True,
        "revision": revision,
        "records": records,
    }


@router.get("/grades")
def get_grades(
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    return read_collection(
        StudentGradeProfile, session, student
    )


@router.put("/grades")
def put_grades(
    data: GradeUpdate,
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    return save_collection(
        StudentGradeProfile, data, session, student
    )


@router.get("/marks")
def get_marks(
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    return read_collection(
        StudentMarksProfile, session, student
    )


@router.put("/marks")
def put_marks(
    data: MarksUpdate,
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    return save_collection(
        StudentMarksProfile, data, session, student
    )


@router.get("/schedule")
def get_schedule(
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    return read_collection(
        StudentExamProfile, session, student
    )


@router.put("/schedule")
def put_schedule(
    data: ExamUpdate,
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    return save_collection(
        StudentExamProfile, data, session, student
    )
