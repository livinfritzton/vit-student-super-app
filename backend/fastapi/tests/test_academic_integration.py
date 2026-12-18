import unittest

from app.academic.providers.vtop_provider import VTOPProvider
from app.academic.response_adapter import adapt_attendance_response
from app.academic.sync_service import AcademicSyncService
from app.academic.errors import ProviderError


class TestAcademicIntegration(unittest.IsolatedAsyncioTestCase):

    async def test_complete_pipeline(self):

        async def fetch_data(semester_id):
            response = {
                "attRes": {
                    "semester": semester_id,
                    "attendance": [
                        {
                            "courseCode": "BACSE104",
                            "courseTitle": "Structured and OOP",
                            "courseType": "Theory",
                            "classId": "TEST001",
                            "slotName": "A1",
                            "attendedClasses": 18,
                            "totalClasses": 20,
                        },
                        {
                            "courseCode": "BACHY105",
                            "courseTitle": "Applied Chemistry",
                            "courseType": "Theory",
                            "classId": "TEST002",
                            "slotName": "B1",
                            "attendedClasses": 19,
                            "totalClasses": 20,
                        },
                    ],
                }
            }

            return adapt_attendance_response(
                response, semester_id
            )

        provider = VTOPProvider(fetch_data)
        service = AcademicSyncService(provider)

        snapshot = await service.sync("TEST-SEM-2")

        self.assertEqual(len(snapshot.attendance), 2)
        self.assertEqual(snapshot.attendance[0].percentage, 90.0)
        self.assertEqual(snapshot.attendance[1].percentage, 95.0)
        self.assertEqual(snapshot.semester_id, "TEST-SEM-2")

        attended = sum(
            item.attended for item in snapshot.attendance
        )

        total = sum(
            item.total for item in snapshot.attendance
        )

        self.assertEqual(attended, 37)
        self.assertEqual(total, 40)
        self.assertEqual(attended / total * 100, 92.5)

    async def test_failed_pipeline(self):

        async def fetch_data(semester_id):
            return adapt_attendance_response(
                {"error": "Session expired"},
                semester_id,
            )

        provider = VTOPProvider(fetch_data)
        service = AcademicSyncService(provider)

        with self.assertRaises(ProviderError):
            await service.sync("TEST-SEM-2")


if __name__ == "__main__":
    unittest.main()