import unittest
from app.academic.response_adapter import adapt_attendance_response
from app.academic.errors import InvalidAcademicData


class TestMarksAdapter(unittest.TestCase):

    def setUp(self):
        self.response = {
            "attRes": {
                "semester": "TEST",
                "attendance": [
                    {
                        "courseCode": "BACSE104",
                        "courseTitle": "Structured and OOP",
                        "courseType": "Theory",
                        "classId": "TEST001",
                        "slotName": "A1",
                        "attendedClasses": 18,
                        "totalClasses": 20,
                        "credits": "4",
                        "slotVenue": "AB1-301",
                        "category": "PCC",
                    }
                ],
            },
            "marksRes": {
                "courses": [
                    {
                        "classNbr": "TEST001",
                        "courseCode": "BACSE104",
                        "courseTitle": "Structured and OOP",
                        "courseType": "Theory",
                        "slot": "A1",
                        "assessments": [
                            {
                                "title": "CAT 1",
                                "maxMark": "50",
                                "scoredMark": "45",
                                "weightagePercent": "15",
                                "status": "Published",
                            }
                        ],
                    }
                ]
            },
        }

    def test_registered_courses(self):
        result = adapt_attendance_response(self.response, "TEST")
        course = result["registered_courses"][0]

        self.assertEqual(course["credits"], 4.0)
        self.assertEqual(course["venue"], "AB1-301")
        self.assertEqual(course["category"], "PCC")

    def test_marks_conversion(self):
        result = adapt_attendance_response(self.response, "TEST")
        mark = result["marks"][0]["assessments"][0]

        self.assertEqual(mark["maximum_mark"], 50.0)
        self.assertEqual(mark["scored_mark"], 45.0)
        self.assertEqual(mark["weightage_percent"], 15.0)

    def test_unpublished_marks(self):
        self.response["marksRes"]["courses"][0][
            "assessments"
        ][0]["scoredMark"] = "-"

        result = adapt_attendance_response(self.response, "TEST")

        self.assertIsNone(
            result["marks"][0]["assessments"][0]["scored_mark"]
        )

    def test_missing_credits(self):
        self.response["attRes"]["attendance"][0]["credits"] = None

        result = adapt_attendance_response(self.response, "TEST")

        self.assertIsNone(
            result["registered_courses"][0]["credits"]
        )

    def test_invalid_marks_response(self):
        self.response["marksRes"] = "Parser error"

        with self.assertRaises(InvalidAcademicData):
            adapt_attendance_response(self.response, "TEST")

    def test_missing_marks_section(self):
        del self.response["marksRes"]

        result = adapt_attendance_response(self.response, "TEST")

        self.assertEqual(result["marks"], [])

    def test_negative_marks(self):
        self.response["marksRes"]["courses"][0][
            "assessments"
        ][0]["scoredMark"] = "-5"

        with self.assertRaises(InvalidAcademicData):
            adapt_attendance_response(self.response, "TEST")


if __name__ == "__main__":
    unittest.main()