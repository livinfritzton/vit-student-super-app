from app.academic.normalizer import normalize_attendance
from app.academic.errors import InvalidAcademicData


def adapt_attendance_response(
    response: dict,
    semester_id: str,
) -> dict:

    if not isinstance(response, dict):
        raise InvalidAcademicData(
            "Invalid academic response"
        )

    if response.get("error"):
        raise InvalidAcademicData(
            "Academic source returned an error"
        )

    attendance_response = response.get("attRes")

    if not isinstance(attendance_response, dict):
        raise InvalidAcademicData(
            "Attendance section is missing"
        )

    returned_semester = attendance_response.get(
        "semester"
    )

    if returned_semester != semester_id:
        raise InvalidAcademicData(
            "Semester mismatch"
        )

    records = attendance_response.get("attendance")

    if not isinstance(records, list):
        raise InvalidAcademicData(
            "Invalid attendance section"
        )

    if not all(isinstance(row, dict) for row in records):
        raise InvalidAcademicData(
            "Invalid attendance record"
        )

    attendance = normalize_attendance(records)

    return {
        "semester_id": semester_id,
        "attendance": [
            item.model_dump(mode="json")
            for item in attendance
        ],
    }