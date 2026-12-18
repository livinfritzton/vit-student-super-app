from app.academic.attendance_html import (
    parse_attendance_html,
)
from app.academic.response_adapter import (
    adapt_attendance_response,
)
from app.academic.schemas import AcademicSnapshot


def import_attendance_html(
    html: str,
    semester_id: str,
) -> AcademicSnapshot:

    records = parse_attendance_html(html)

    response = {
        "attRes": {
            "semester": semester_id,
            "attendance": records,
        }
    }

    data = adapt_attendance_response(
        response,
        semester_id,
    )

    return AcademicSnapshot.model_validate({
        **data,
        "source": "student_import",
    })