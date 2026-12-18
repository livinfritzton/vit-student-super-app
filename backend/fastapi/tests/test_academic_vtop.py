import unittest

from app.academic.providers.vtop_provider import VTOPProvider
from app.academic.sync_service import AcademicSyncService
from app.academic.errors import ProviderError


class TestVTOPProvider(unittest.IsolatedAsyncioTestCase):

    async def test_valid_snapshot(self):

        async def fetch_data(semester_id):
            return {
                "semester_id": semester_id,
                "attendance": [
                    {
                        "course": {
                            "course_code": "BACSE104",
                            "course_name": "Structured and OOP",
                            "course_type": "Theory",
                            "class_id": "TEST001",
                            "slot": "A1",
                        },
                        "attended": 18,
                        "total": 20,
                    }
                ],
            }

        provider = VTOPProvider(fetch_data)
        service = AcademicSyncService(provider)

        snapshot = await service.sync("TEST-SEM-2")

        self.assertEqual(snapshot.source, "vtop")
        self.assertEqual(snapshot.semester_id, "TEST-SEM-2")
        self.assertEqual(snapshot.attendance[0].percentage, 90)

    async def test_semester_mismatch(self):

        async def fetch_data(semester_id):
            return {"semester_id": "WRONG-SEMESTER"}

        provider = VTOPProvider(fetch_data)

        with self.assertRaises(ProviderError):
            await provider.fetch_snapshot("TEST-SEM-2")

    async def test_connection_failure(self):

        async def fetch_data(semester_id):
            raise ConnectionError("Connection failed")

        provider = VTOPProvider(fetch_data)

        with self.assertRaises(ProviderError):
            await provider.fetch_snapshot("TEST-SEM-2")

    async def test_timeout(self):

        async def fetch_data(semester_id):
            raise TimeoutError("Request timed out")

        provider = VTOPProvider(fetch_data)

        with self.assertRaises(ProviderError):
            await provider.fetch_snapshot("TEST-SEM-2")

    async def test_invalid_response(self):

        async def fetch_data(semester_id):
            return None

        provider = VTOPProvider(fetch_data)

        with self.assertRaises(ProviderError):
            await provider.fetch_snapshot("TEST-SEM-2")

    async def test_empty_attendance(self):

        async def fetch_data(semester_id):
            return {
                "semester_id": semester_id,
                "attendance": [],
            }

        provider = VTOPProvider(fetch_data)
        snapshot = await provider.fetch_snapshot("TEST-SEM-2")

        self.assertEqual(snapshot.attendance, [])

    async def test_source_override(self):

        async def fetch_data(semester_id):
            return {
                "semester_id": semester_id,
                "source": "demo",
            }

        provider = VTOPProvider(fetch_data)
        snapshot = await provider.fetch_snapshot("TEST-SEM-2")

        self.assertEqual(snapshot.source, "vtop")


if __name__ == "__main__":
    unittest.main()