import unittest

from pydantic import ValidationError
from app.academic.schemas import AcademicSnapshot


class TestExtendedAcademicSnapshot(unittest.TestCase):

    def test_extended_snapshot(self):
        course = {
            "course_code": "BACSE104",
            "course_name": "Structured and OOP",
            "course_type": "Theory",
            "class_id": "TEST001",
            "slot": "A1",
        }

        snapshot = AcademicSnapshot.model_validate({
            "semester_id": "TEST-SEM-2",
            "source": "student_import",
            "registered_courses": [
                {**course, "credits": 4}
            ],
            "timetable": [
                {
                    "course": course,
                    "day": "Monday",
                    "start_time": "08:00",
                    "end_time": "08:50",
                    "venue": "AB1-301",
                }
            ],
            "marks": [
                {
                    "course": course,
                    "assessments": [
                        {
                            "title": "CAT 1",
                            "maximum_mark": 50,
                            "scored_mark": 45,
                        }
                    ],
                }
            ],
            "grades": [
                {
                    "course_code": "BACSE104",
                    "course_name": "Structured and OOP",
                    "credits": 4,
                    "grade": "S",
                }
            ],
            "cgpa": {
                "cgpa": 9.2,
                "credits_earned": 26,
            },
            "examinations": [
                {
                    "course_code": "BACSE104",
                    "course_name": "Structured and OOP",
                    "exam_type": "CAT 1",
                    "exam_date": "2027-02-01",
                }
            ],
        })

        self.assertEqual(len(snapshot.registered_courses), 1)
        self.assertEqual(len(snapshot.timetable), 1)
        self.assertEqual(len(snapshot.marks), 1)
        self.assertEqual(len(snapshot.grades), 1)
        self.assertEqual(snapshot.cgpa.cgpa, 9.2)
        self.assertEqual(len(snapshot.examinations), 1)

        restored = AcademicSnapshot.model_validate_json(
            snapshot.model_dump_json()
        )

        self.assertEqual(snapshot, restored)

    def test_invalid_cgpa(self):
        with self.assertRaises(ValidationError):
            AcademicSnapshot.model_validate({
                "semester_id": "TEST",
                "source": "student_import",
                "cgpa": {"cgpa": 11},
            })

    def test_missing_marks(self):
        from app.academic.schemas import AssessmentMark

        mark = AssessmentMark(
            title="CAT 2",
            maximum_mark=50,
        )

        self.assertIsNone(mark.scored_mark)

    def test_backward_compatibility(self):
        snapshot = AcademicSnapshot(
            semester_id="TEST",
            source="student_import",
        )

        self.assertEqual(snapshot.timetable, [])
        self.assertEqual(snapshot.grades, [])
        self.assertIsNone(snapshot.cgpa)


if __name__ == "__main__":
    unittest.main()