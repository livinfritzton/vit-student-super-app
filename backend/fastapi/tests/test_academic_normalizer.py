import unittest

from app.academic.normalizer import normalize_attendance
from app.academic.errors import InvalidAcademicData


class TestAttendanceNormalizer(unittest.TestCase):

    def setUp(self):
        self.record = {
            "courseCode": "BACSE104",
            "courseTitle": "Structured and OOP",
            "courseType": "Theory",
            "classId": "TEST001",
            "slotName": "A1",
            "faculty": "Test Faculty",
            "attendedClasses": 18,
            "totalClasses": 20,
        }

    def test_valid_record(self):
        result = normalize_attendance([self.record])

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].percentage, 90.0)
        self.assertEqual(result[0].course.course_code, "BACSE104")

    def test_missing_attendance(self):
        self.record["attendedClasses"] = None

        with self.assertRaises(InvalidAcademicData):
            normalize_attendance([self.record])

    def test_invalid_attendance(self):
        self.record["attendedClasses"] = 25

        with self.assertRaises(InvalidAcademicData):
            normalize_attendance([self.record])

    def test_negative_attendance(self):
        self.record["attendedClasses"] = -1

        with self.assertRaises(InvalidAcademicData):
            normalize_attendance([self.record])

    def test_missing_class_id(self):
        self.record["classId"] = None

        with self.assertRaises(InvalidAcademicData):
            normalize_attendance([self.record])

    def test_zero_classes(self):
        self.record["attendedClasses"] = 0
        self.record["totalClasses"] = 0

        result = normalize_attendance([self.record])

        self.assertIsNone(result[0].percentage)

    def test_empty_records(self):
        self.assertEqual(normalize_attendance([]), [])

    def test_multiple_courses(self):
        second = {
            **self.record,
            "courseCode": "BACHY105",
            "courseTitle": "Applied Chemistry",
            "classId": "TEST002",
            "attendedClasses": 19,
        }

        result = normalize_attendance([
            self.record,
            second,
        ])

        self.assertEqual(len(result), 2)
        self.assertEqual(result[0].percentage, 90.0)
        self.assertEqual(result[1].percentage, 95.0)


if __name__ == "__main__":
    unittest.main()