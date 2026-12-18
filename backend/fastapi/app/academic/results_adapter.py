from app.academic.errors import InvalidAcademicData
from app.academic.schemas import (
    CourseGrade,
    CGPASnapshot,
    ExamSnapshot,
)
from app.academic.response_adapter import optional_number


def adapt_grades_response(response: dict, semester_id: str):

    try:
        if response.get("success") is not True:
            raise InvalidAcademicData("Grade retrieval failed")

        semesters = response.get("semesters", {})
        semester = semesters.get(semester_id)

        if not isinstance(semester, dict):
            raise InvalidAcademicData("Semester grades unavailable")

        grades = []

        for record in semester.get("grades", []):

            grade = CourseGrade.model_validate({
                "course_code": record.get("courseCode"),
                "course_name": record.get("courseTitle"),
                "credits": optional_number(
                    record.get("creditsEarned")
                ),
                "grade": record.get("grade"),
            })

            grades.append(grade.model_dump(mode="json"))

        overall = response.get("overall", {})
        summary = overall.get("cgpa", {})

        cgpa = CGPASnapshot.model_validate({
            "cgpa": optional_number(summary.get("cgpa")),
            "credits_earned": optional_number(
                summary.get("creditsEarned")
            ),
            "credits_registered": optional_number(
                summary.get("creditsRegistered")
            ),
        })

        return {
            "grades": grades,
            "cgpa": cgpa.model_dump(mode="json"),
        }

    except (ValueError, TypeError, AttributeError) as exc:
        raise InvalidAcademicData("Invalid grade data") from exc


def adapt_examination_response(response: dict, semester_id: str):

    try:
        if response.get("success") is not True:
            raise InvalidAcademicData("Examination retrieval failed")

        schedule = response.get("schedule")

        if not isinstance(schedule, dict):
            raise InvalidAcademicData("Examination schedule missing")

        if schedule.get("semester") != semester_id:
            raise InvalidAcademicData("Semester mismatch")

        groups = schedule.get("Schedule")

        if not isinstance(groups, dict):
            raise InvalidAcademicData("Invalid examination schedule")

        examinations = []

        for exam_type, records in groups.items():

            if not isinstance(records, list):
                raise InvalidAcademicData("Invalid examination records")

            for record in records:

                exam = ExamSnapshot.model_validate({
                    "course_code": record.get("courseCode"),
                    "course_name": record.get("courseTitle"),
                    "class_id": record.get("classId") or "",
                    "exam_type": exam_type,
                    "exam_date": record.get("examDate"),
                    "exam_time": record.get("examTime") or "",
                    "reporting_time": record.get("reportingTime") or "",
                    "venue": record.get("venue") or "",
                    "seat_number": record.get("seatNo") or "",
                    "slot": record.get("slot") or "",
                })

                examinations.append(
                    exam.model_dump(mode="json")
                )

        return {"examinations": examinations}

    except (ValueError, TypeError, AttributeError) as exc:
        raise InvalidAcademicData("Invalid examination data") from exc