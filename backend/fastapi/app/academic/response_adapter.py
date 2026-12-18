from app.academic.normalizer import normalize_attendance
from app.academic.errors import InvalidAcademicData
from app.academic.schemas import RegisteredCourse, CourseMarks


def optional_number(value):
    if value is None:
        return None

    if str(value).strip() in ("", "-", "N/A"):
        return None

    return float(value)


def adapt_attendance_response(
    response: dict,
    semester_id: str,
) -> dict:

    if not isinstance(response, dict):
        raise InvalidAcademicData("Invalid academic response")

    if response.get("error"):
        raise InvalidAcademicData("Academic source returned an error")

    attendance_response = response.get("attRes")

    if not isinstance(attendance_response, dict):
        raise InvalidAcademicData("Attendance section is missing")

    if attendance_response.get("semester") != semester_id:
        raise InvalidAcademicData("Semester mismatch")

    records = attendance_response.get("attendance")

    if not isinstance(records, list):
        raise InvalidAcademicData("Invalid attendance section")

    if not all(isinstance(row, dict) for row in records):
        raise InvalidAcademicData("Invalid attendance record")

    attendance = normalize_attendance(records)

    result = {
        "semester_id": semester_id,
        "attendance": [
            item.model_dump(mode="json")
            for item in attendance
        ],
    }

    registered_courses = []
    marks = []

    try:
        for record, item in zip(records, attendance):

            course = RegisteredCourse.model_validate({
                **item.course.model_dump(),
                "credits": optional_number(
                    record.get("credits")
                ),
                "venue": record.get("slotVenue") or "",
                "category": record.get("category") or "",
            })

            registered_courses.append(
                course.model_dump(mode="json")
            )

        marks_response = response.get("marksRes")

        if marks_response is not None:

            if not isinstance(marks_response, dict):
                raise InvalidAcademicData(
                    "Invalid marks response"
                )

            mark_records = marks_response.get("courses", [])

            if not isinstance(mark_records, list):
                raise InvalidAcademicData(
                    "Invalid marks records"
                )

            for record in mark_records:

                assessments = []

                for assessment in record.get("assessments", []):

                    assessments.append({
                        "title": assessment.get("title"),
                        "maximum_mark": optional_number(
                            assessment.get("maxMark")
                        ),
                        "scored_mark": optional_number(
                            assessment.get("scoredMark")
                        ),
                        "weightage_percent": optional_number(
                            assessment.get("weightagePercent")
                        ),
                        "status": assessment.get("status") or "",
                    })

                course_marks = CourseMarks.model_validate({
                    "course": {
                        "course_code": record.get("courseCode"),
                        "course_name": record.get("courseTitle"),
                        "course_type": record.get("courseType") or "",
                        "class_id": record.get("classNbr"),
                        "slot": record.get("slot") or "",
                        "faculty_name": record.get("faculty") or "",
                    },
                    "assessments": assessments,
                })

                marks.append(
                    course_marks.model_dump(mode="json")
                )

    except (ValueError, TypeError, AttributeError) as exc:
        raise InvalidAcademicData(
            "Invalid registered course or marks data"
        ) from exc

    result["registered_courses"] = registered_courses
    result["marks"] = marks

    return result