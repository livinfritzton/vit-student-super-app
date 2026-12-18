from app.academic.schemas import AttendanceSnapshot
from app.academic.errors import InvalidAcademicData


def normalize_attendance(records: list[dict]) -> list[AttendanceSnapshot]:

    normalized = []

    for record in records:

        attended = record.get("attendedClasses")
        total = record.get("totalClasses")

        if attended is None or total is None:
            raise InvalidAcademicData(
                "Attendance counts are unavailable"
            )

        try:
            snapshot = AttendanceSnapshot.model_validate({
                "course": {
                    "course_code": record.get("courseCode"),
                    "course_name": record.get("courseTitle"),
                    "course_type": record.get("courseType") or "",
                    "class_id": record.get("classId"),
                    "slot": record.get("slotName") or "",
                    "faculty_name": record.get("faculty") or "",
                },
                "attended": attended,
                "total": total,
            })

            normalized.append(snapshot)

        except (ValueError, TypeError) as exc:
            raise InvalidAcademicData(
                "Invalid attendance record"
            ) from exc

    return normalized