
from copy import deepcopy

from pydantic import ValidationError

from app.academic.provider import AcademicProvider
from app.academic.schemas import AcademicSnapshot
from app.academic.errors import (
    InvalidAcademicData,
    SemesterMismatch,
)


class ImportProvider(AcademicProvider):

    def __init__(self, data: dict):
        self.data = deepcopy(data)

    async def fetch_snapshot(
        self,
        semester_id: str
    ) -> AcademicSnapshot:

        payload = {
            **self.data,
            "source": "student_import",
        }

        try:
            snapshot = AcademicSnapshot.model_validate(
                payload
            )
        except ValidationError as exc:
            raise InvalidAcademicData(
                "Invalid academic import data"
            ) from exc

        if snapshot.semester_id != semester_id:
            raise SemesterMismatch(
                "Imported semester does not match"
            )

        return snapshot
