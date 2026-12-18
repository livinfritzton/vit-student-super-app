import unittest

from app.academic.unified_adapter import build_academic_snapshot
from app.academic.errors import InvalidAcademicData


class TestUnifiedAcademicSnapshot(unittest.TestCase):

    def setUp(self):
        self.semester = "TEST"

        self.attendance = {
            "attRes": {
                "semester": self.semester,
                "attendance": [{
                    "courseCode": "BACSE104",
                    "courseTitle": "Structured and OOP",
                    "courseType": "Theory",
                    "classId": "TEST001",
                    "slotName": "A1",
                    "credits": "4",
                    "attendedClasses": 18,
                    "totalClasses": 20,
                }],
            },
            "marksRes": {
                "courses": [{
                    "courseCode": "BACSE104",
                    "courseTitle": "Structured and OOP",
                    "courseType": "Theory",
                    "classNbr": "TEST001",
                    "assessments": [{
                        "title": "CAT 1",
                        "maxMark": "50",
                        "scoredMark": "45",
                        "weightagePercent": "15",
                    }],
                }]
            },
        }

        self.grades = {
            "success": True,
            "semesters": {
                self.semester: {
                    "grades": [{
                        "courseCode": "BACSE104",
                        "courseTitle": "Structured and OOP",
                        "creditsEarned": "4",
                        "grade": "S",
                    }]
                }
            },
            "overall": {
                "cgpa": {
                    "cgpa": "9.2",
                    "creditsEarned": "26",
                    "creditsRegistered": "26",
                }
            },
        }

        self.exams = {
            "success": True,
            "schedule": {
                "semester": self.semester,
                "Schedule": {
                    "CAT1": [{
                        "courseCode": "BACSE104",
                        "courseTitle": "Structured and OOP",
                        "classId": "TEST001",
                        "examDate": "2027-02-01",
                        "examTime": "09:00",
                        "venue": "AB1-301",
                        "seatNo": "12",
                    }]
                },
            },
        }

        self.timetable = [{
            "course": {
                "course_code": "BACSE104",
                "course_name": "Structured and OOP",
                "course_type": "Theory",
                "class_id": "TEST001",
                "slot": "A1",
            },
            "day": "Monday",
            "start_time": "08:00",
            "end_time": "08:50",
            "venue": "AB1-301",
        }]

    def test_complete_snapshot(self):
        result = build_academic_snapshot(
            self.semester,
            self.attendance,
            self.grades,
            self.exams,
            self.timetable,
        )

        self.assertEqual(len(result["attendance"]), 1)
        self.assertEqual(len(result["registered_courses"]), 1)
        self.assertEqual(len(result["marks"]), 1)
        self.assertEqual(len(result["grades"]), 1)
        self.assertEqual(len(result["examinations"]), 1)
        self.assertEqual(len(result["timetable"]), 1)

        self.assertEqual(result["cgpa"]["cgpa"], 9.2)
        self.assertEqual(result["grades"][0]["grade"], "S")
        self.assertEqual(result["source"], "student_import")

    def test_attendance_only(self):
        result = build_academic_snapshot(
            self.semester,
            self.attendance,
        )

        self.assertEqual(len(result["attendance"]), 1)
        self.assertEqual(result["grades"], [])
        self.assertEqual(result["examinations"], [])
        self.assertEqual(result["timetable"], [])
        self.assertIsNone(result["cgpa"])

    def test_invalid_grades(self):
        with self.assertRaises(InvalidAcademicData):
            build_academic_snapshot(
                self.semester,
                self.attendance,
                {"success": False},
            )

    def test_exam_semester_mismatch(self):
        self.exams["schedule"]["semester"] = "WRONG"

        with self.assertRaises(InvalidAcademicData):
            build_academic_snapshot(
                self.semester,
                self.attendance,
                examination_response=self.exams,
            )

    def test_invalid_cgpa(self):
        self.grades["overall"]["cgpa"]["cgpa"] = "11"

        with self.assertRaises(InvalidAcademicData):
            build_academic_snapshot(
                self.semester,
                self.attendance,
                self.grades,
            )

    def test_invalid_timetable(self):
        with self.assertRaises(InvalidAcademicData):
            build_academic_snapshot(
                self.semester,
                self.attendance,
                timetable_entries=[{}],
            )


if __name__ == "__main__":
    unittest.main()