
import unittest

from sqlmodel import SQLModel, Session, create_engine, select

import app.database

from app.academic.repository import AcademicRepository
from app.academic.schemas import AcademicSnapshot
from app.models.academic_snapshot import StudentAcademicSnapshot


class TestAcademicRepository(unittest.TestCase):

    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        SQLModel.metadata.create_all(self.engine)

        self.session = Session(self.engine)
        self.repository = AcademicRepository(self.session)

    def tearDown(self):
        self.session.close()
        self.engine.dispose()

    def snapshot(self, semester="SEM-2", source="student_import"):
        return AcademicSnapshot(
            semester_id=semester,
            source=source,
            attendance=[],
        )

    def test_save_snapshot(self):
        record = self.repository.save(
            "student-a", self.snapshot()
        )

        self.assertEqual(record.revision, 1)
        self.assertEqual(record.student_id, "student-a")

    def test_update_revision(self):
        self.repository.save("student-a", self.snapshot())

        record = self.repository.save(
            "student-a", self.snapshot()
        )

        self.assertEqual(record.revision, 2)

    def test_no_duplicate_snapshots(self):
        for _ in range(5):
            self.repository.save(
                "student-a", self.snapshot()
            )

        records = self.session.exec(
            select(StudentAcademicSnapshot)
        ).all()

        self.assertEqual(len(records), 1)
        self.assertEqual(records[0].revision, 5)

    def test_student_isolation(self):
        self.repository.save(
            "student-a", self.snapshot()
        )

        result = self.repository.load(
            "student-b", "SEM-2", "student_import"
        )

        self.assertIsNone(result)

    def test_semester_isolation(self):
        self.repository.save(
            "student-a", self.snapshot("SEM-1")
        )

        result = self.repository.load(
            "student-a", "SEM-2", "student_import"
        )

        self.assertIsNone(result)

    def test_source_isolation(self):
        self.repository.save(
            "student-a", self.snapshot()
        )

        result = self.repository.load(
            "student-a", "SEM-2", "vtop"
        )

        self.assertIsNone(result)

    def test_load_snapshot(self):
        self.repository.save(
            "student-a", self.snapshot()
        )

        result = self.repository.load(
            "student-a", "SEM-2", "student_import"
        )

        self.assertIsNotNone(result)
        self.assertEqual(result.semester_id, "SEM-2")

    def test_missing_snapshot(self):
        result = self.repository.load(
            "unknown", "SEM-2", "student_import"
        )

        self.assertIsNone(result)


if __name__ == "__main__":
    unittest.main()
