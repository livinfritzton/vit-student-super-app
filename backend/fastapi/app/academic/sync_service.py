
from app.academic.provider import AcademicProvider
from app.academic.schemas import AcademicSnapshot
from app.academic.errors import (
    AcademicError,
    InvalidAcademicData,
    SemesterMismatch,
    SyncError,
)


class AcademicSyncService:

    def __init__(self, provider: AcademicProvider):
        self.provider = provider

    async def sync(
        self,
        semester_id: str
    ) -> AcademicSnapshot:

        try:
            snapshot = await self.provider.fetch_snapshot(
                semester_id
            )

            if snapshot.semester_id != semester_id:
                raise SemesterMismatch(
                    "Unexpected semester"
                )

            class_ids = [
                record.course.class_id
                for record in snapshot.attendance
            ]

            if len(class_ids) != len(set(class_ids)):
                raise InvalidAcademicData(
                    "Duplicate attendance records"
                )

            return snapshot

        except AcademicError:
            raise

        except Exception as exc:
            raise SyncError(
                "Academic synchronization failed"
            ) from exc
