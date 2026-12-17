
from sqlmodel import Session, select

from app.models.academic_snapshot import StudentAcademicSnapshot
from app.academic.schemas import AcademicSnapshot


class AcademicRepository:

    def __init__(self, session: Session):
        self.session = session

    def get(
        self,
        student_id: str,
        semester_id: str,
        source: str
    ) -> StudentAcademicSnapshot | None:

        statement = select(StudentAcademicSnapshot).where(
            StudentAcademicSnapshot.student_id == student_id,
            StudentAcademicSnapshot.semester_id == semester_id,
            StudentAcademicSnapshot.source == source,
        )

        return self.session.exec(statement).first()

    def save(
        self,
        student_id: str,
        snapshot: AcademicSnapshot
    ) -> StudentAcademicSnapshot:

        existing = self.get(
            student_id,
            snapshot.semester_id,
            snapshot.source,
        )

        payload = snapshot.model_dump_json()

        if existing:
            existing.payload_json = payload
            existing.synced_at = snapshot.synced_at
            existing.revision += 1

            record = existing

        else:
            record = StudentAcademicSnapshot(
                student_id=student_id,
                semester_id=snapshot.semester_id,
                source=snapshot.source,
                payload_json=payload,
                synced_at=snapshot.synced_at,
                revision=1,
            )

        try:
            self.session.add(record)
            self.session.commit()
            self.session.refresh(record)
        except Exception:
            self.session.rollback()
            raise

        return record

    def load(
        self,
        student_id: str,
        semester_id: str,
        source: str
    ) -> AcademicSnapshot | None:

        record = self.get(
            student_id,
            semester_id,
            source,
        )

        if record is None:
            return None

        return AcademicSnapshot.model_validate_json(
            record.payload_json
        )
