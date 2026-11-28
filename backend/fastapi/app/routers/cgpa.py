from fastapi import APIRouter, Depends
from sqlmodel import Session

from app.database import get_session
from app.models.cgpa import CGPAProfile
from app.schemas.cgpa import (
    CGPAProfileUpdate,
    SGPACalculate,
    CGPAPredict,
)

router = APIRouter(prefix="/cgpa", tags=["CGPA"])

GRADE_POINTS = {
    "S": 10,
    "A": 9,
    "B": 8,
    "C": 7,
    "D": 6,
    "E": 5,
    "F": 0,
}


def get_profile(session: Session):
    return session.get(CGPAProfile, 1)


@router.get("/profile")
def read_profile(session: Session = Depends(get_session)):
    profile = get_profile(session)

    if profile is None:
        return {
            "current_cgpa": None,
            "completed_credits": 0,
            "target_cgpa": 9.0,
            "configured": False,
        }

    return {
        "current_cgpa": (
            profile.current_cgpa
            if profile.completed_credits > 0
            else None
        ),
        "completed_credits": profile.completed_credits,
        "target_cgpa": profile.target_cgpa,
        "configured": True,
    }


@router.put("/profile")
def update_profile(
    data: CGPAProfileUpdate,
    session: Session = Depends(get_session),
):
    profile = get_profile(session)

    if profile is None:
        profile = CGPAProfile(id=1)

    profile.current_cgpa = data.current_cgpa
    profile.completed_credits = data.completed_credits
    profile.target_cgpa = data.target_cgpa

    session.add(profile)
    session.commit()
    session.refresh(profile)

    return read_profile(session)


@router.post("/calculate")
def calculate_sgpa(data: SGPACalculate):
    total_credits = sum(
        subject.credits for subject in data.subjects
    )

    total_points = sum(
        subject.credits * GRADE_POINTS[subject.grade]
        for subject in data.subjects
    )

    return {
        "sgpa": round(total_points / total_credits, 2),
        "total_credits": total_credits,
        "total_grade_points": total_points,
        "subjects_count": len(data.subjects),
    }


@router.post("/predict")
def predict_cgpa(
    data: CGPAPredict,
    session: Session = Depends(get_session),
):
    profile = get_profile(session)

    current_cgpa = profile.current_cgpa if profile else 0
    completed_credits = profile.completed_credits if profile else 0

    upcoming = data.upcoming_credits
    total_credits = completed_credits + upcoming

    existing_points = current_cgpa * completed_credits

    projected = (
        existing_points + data.expected_sgpa * upcoming
    ) / total_credits

    required = (
        data.target_cgpa * total_credits - existing_points
    ) / upcoming

    maximum = (
        existing_points + 10 * upcoming
    ) / total_credits

    return {
        "current_cgpa": current_cgpa if completed_credits else None,
        "completed_credits": completed_credits,
        "upcoming_credits": upcoming,
        "expected_sgpa": data.expected_sgpa,
        "projected_cgpa": round(projected, 2),
        "target_cgpa": data.target_cgpa,
        "required_sgpa": round(max(0, required), 4),
        "maximum_possible_cgpa": round(maximum, 2),
        "target_achievable": required <= 10,
        "total_credits": total_credits,
    }
