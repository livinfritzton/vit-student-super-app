import unittest

from app.academic.response_adapter import adapt_attendance_response
from app.academic.errors import InvalidAcademicData


class TestAcademicResponseAdapter(unittest.TestCase):

    def setUp(self):
        self.response = {
            "attRes": {
                "semester": "TEST-SEM-2",
                "attendance": [
                    {
                        "courseCode": "BACSE104",
                        "courseTitle": "Structured and OOP",
                        "courseType": "Theory",
                        "classId": "TEST001",
                        "slotName": "A1",
                        "attendedClasses": 18,
                        "totalClasses": 20,
                    }
                ],
            }
        }

    def test_valid_response(self):
        result = adapt_attendance_response(
            self.response, "TEST-SEM-2"
        )

        self.assertEqual(result["semester_id"], "TEST-SEM-2")
        self.assertEqual(len(result["attendance"]), 1)
        self.assertEqual(result["attendance"][0]["attended"], 18)

    def test_missing_attendance_section(self):
        with self.assertRaises(InvalidAcademicData):
            adapt_attendance_response({}, "TEST-SEM-2")

    def test_semester_mismatch(self):
        with self.assertRaises(InvalidAcademicData):
            adapt_attendance_response(
                self.response, "WRONG-SEMESTER"
            )

    def test_upstream_error(self):
        with self.assertRaises(InvalidAcademicData):
            adapt_attendance_response(
                {"error": "Session expired"},
                "TEST-SEM-2",
            )

    def test_invalid_response_type(self):
        with self.assertRaises(InvalidAcademicData):
            adapt_attendance_response(
                "Invalid response", "TEST-SEM-2"
            )

    def test_invalid_attendance_type(self):
        self.response["attRes"]["attendance"] = "Error"

        with self.assertRaises(InvalidAcademicData):
            adapt_attendance_response(
                self.response, "TEST-SEM-2"
            )

    def test_empty_attendance(self):
        self.response["attRes"]["attendance"] = []

        result = adapt_attendance_response(
            self.response, "TEST-SEM-2"
        )

        self.assertEqual(result["attendance"], [])

    def test_invalid_record_type(self):
        self.response["attRes"]["attendance"] = [None]

        with self.assertRaises(InvalidAcademicData):
            adapt_attendance_response(
                self.response, "TEST-SEM-2"
            )


if __name__ == "__main__":
    unittest.main()