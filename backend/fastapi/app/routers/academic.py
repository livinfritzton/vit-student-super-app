
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session

from app.database import get_session
from app.models.student import StudentProfile
from app.routers.auth import get_current_student

from app.academic.providers.import_provider import ImportProvider
from app.academic.sync_service import AcademicSyncService
from app.academic.repository import AcademicRepository
from app.academic.errors import AcademicError


router = APIRouter(
    prefix="/academic",
    tags=["Academic Sync"],
)


@router.get("/status")
def academic_status():
    return {
        "academic_sync": True,
        "student_import": True,
        "live_vtop": False,
        "supported_features": [
            "attendance",
            "registered_courses",
            "timetable",
            "marks",
            "grades",
            "cgpa",
            "examinations",
        ],
    }


@router.post("/import")
async def import_academic_data(
    data: dict,
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    semester_id = data.get("semester_id")

    if not isinstance(semester_id, str) or not semester_id.strip():
        raise HTTPException(
            status_code=422,
            detail="Valid semester_id is required",
        )

    provider = ImportProvider(data)
    service = AcademicSyncService(provider)

    try:
        snapshot = await service.sync(semester_id)

    except AcademicError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

    repository = AcademicRepository(session)

    record = repository.save(
        student.id,
        snapshot,
    )

    return {
        "message": "Academic data imported successfully",
        "revision": record.revision,
        "snapshot": snapshot.model_dump(mode="json"),
    }


@router.get("/snapshot")
def get_academic_snapshot(
    semester_id: str,
    source: Literal[
        "demo",
        "student_import",
        "vtop"
    ] = "student_import",
    session: Session = Depends(get_session),
    student: StudentProfile = Depends(get_current_student),
):
    repository = AcademicRepository(session)

    record = repository.get(
        student.id,
        semester_id,
        source,
    )

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Academic snapshot not found",
        )

    snapshot = repository.load(
        student.id,
        semester_id,
        source,
    )

    return {
        "revision": record.revision,
        "snapshot": snapshot.model_dump(mode="json"),
    }