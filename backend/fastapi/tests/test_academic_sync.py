
import unittest
from copy import deepcopy

from app.academic.providers.import_provider import ImportProvider
from app.academic.sync_service import AcademicSyncService
from app.academic.errors import (
    InvalidAcademicData,
    SemesterMismatch,
)


SAMPLE_DATA = {
    "semester_id": "TEST-SEM-2",
    "attendance": [
        {
            "course": {
                "course_code": "BACSE104",
                "course_name": "Structured and OOP",
                "course_type": "Theory",
                "slot": "A1",
                "class_id": "TEST001",
                "faculty_name": "Test Faculty",
            },
            "attended": 18,
            "total": 20,
        }
    ],
}


class TestAcademicSync(unittest.IsolatedAsyncioTestCase):

    async def test_valid_attendance(self):
        provider = ImportProvider(SAMPLE_DATA)
        service = AcademicSyncService(provider)

        result = await service.sync("TEST-SEM-2")

        self.assertEqual(len(result.attendance), 1)
        self.assertEqual(result.attendance[0].percentage, 90.0)
        self.assertEqual(result.source, "student_import")

    async def test_invalid_attendance(self):
        data = deepcopy(SAMPLE_DATA)
        data["attendance"][0]["attended"] = 25

        service = AcademicSyncService(ImportProvider(data))

        with self.assertRaises(InvalidAcademicData):
            await service.sync("TEST-SEM-2")

    async def test_negative_attendance(self):
        data = deepcopy(SAMPLE_DATA)
        data["attendance"][0]["attended"] = -1

        service = AcademicSyncService(ImportProvider(data))

        with self.assertRaises(InvalidAcademicData):
            await service.sync("TEST-SEM-2")

    async def test_duplicate_records(self):
        data = deepcopy(SAMPLE_DATA)
        data["attendance"].append(
            deepcopy(data["attendance"][0])
        )

        service = AcademicSyncService(ImportProvider(data))

        with self.assertRaises(InvalidAcademicData):
            await service.sync("TEST-SEM-2")

    async def test_semester_mismatch(self):
        service = AcademicSyncService(
            ImportProvider(SAMPLE_DATA)
        )

        with self.assertRaises(SemesterMismatch):
            await service.sync("WRONG-SEMESTER")

    async def test_zero_classes(self):
        data = deepcopy(SAMPLE_DATA)
        data["attendance"][0]["attended"] = 0
        data["attendance"][0]["total"] = 0

        service = AcademicSyncService(ImportProvider(data))
        result = await service.sync("TEST-SEM-2")

        self.assertIsNone(result.attendance[0].percentage)

    async def test_empty_attendance(self):
        data = deepcopy(SAMPLE_DATA)
        data["attendance"] = []

        service = AcademicSyncService(ImportProvider(data))
        result = await service.sync("TEST-SEM-2")

        self.assertEqual(result.attendance, [])

    async def test_source_override(self):
        data = deepcopy(SAMPLE_DATA)
        data["source"] = "vtop"

        service = AcademicSyncService(ImportProvider(data))
        result = await service.sync("TEST-SEM-2")

        self.assertEqual(result.source, "student_import")


if __name__ == "__main__":
    unittest.main()
