from app.academic.response_adapter import adapt_attendance_response
from app.academic.results_adapter import (
    adapt_grades_response,
    adapt_examination_response,
)
from app.academic.schemas import AcademicSnapshot
from app.academic.errors import InvalidAcademicData


def build_academic_snapshot(
    semester_id: str,
    attendance_response: dict,
    grades_response: dict | None = None,
    examination_response: dict | None = None,
    timetable_entries: list[dict] | None = None,
) -> dict:

    data = adapt_attendance_response(
        attendance_response,
        semester_id,
    )

    if grades_response is not None:
        data.update(
            adapt_grades_response(
                grades_response,
                semester_id,
            )
        )

    if examination_response is not None:
        data.update(
            adapt_examination_response(
                examination_response,
                semester_id,
            )
        )

    if timetable_entries is not None:
        data["timetable"] = timetable_entries

    try:
        snapshot = AcademicSnapshot.model_validate({
            **data,
            "source": "student_import",
        })

        return snapshot.model_dump(mode="json")

    except (ValueError, TypeError) as exc:
        raise InvalidAcademicData(
            "Invalid unified academic snapshot"
        ) from exc