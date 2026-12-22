from bs4 import BeautifulSoup

from app.academic.errors import InvalidAcademicData
from app.academic.schemas import CourseMarks


def clean_text(cell):
    return " ".join(cell.get_text(" ", strip=True).split())


def parse_number(value):
    value = value.strip().replace("%", "")

    if value.upper() in ("", "-", "--", "N/A", "NA"):
        return None

    try:
        return float(value)
    except ValueError as exc:
        raise InvalidAcademicData(
            "Invalid numeric mark"
        ) from exc


def get_rows(table):
    return [
        row for row in table.find_all("tr")
        if row.find_parent("table") is table
    ]


def get_cells(row):
    return row.find_all(
        ["td", "th"],
        recursive=False
    )


def parse_marks_html(html: str) -> list[CourseMarks]:

    soup = BeautifulSoup(html, "html.parser")

    main_table = soup.select_one("table.customTable")

    if main_table is None:
        raise InvalidAcademicData(
            "Marks table not found"
        )

    rows = get_rows(main_table)

    if not rows:
        raise InvalidAcademicData(
            "Empty marks table"
        )

    headers = [
        clean_text(cell)
        for cell in get_cells(rows[0])
    ]

    if headers[1:4] != [
        "ClassNbr",
        "Course Code",
        "Course Title"
    ]:
        raise InvalidAcademicData(
            "Unexpected marks table format"
        )

    courses = []
    seen_classes = set()

    for index in range(1, len(rows), 2):

        course_cells = get_cells(rows[index])

        if len(course_cells) != 9:
            raise InvalidAcademicData(
                f"Invalid course row {index}"
            )

        values = [
            clean_text(cell)
            for cell in course_cells
        ]

        class_id = values[1]

        if not class_id or class_id in seen_classes:
            raise InvalidAcademicData(
                "Missing or duplicate class ID"
            )

        seen_classes.add(class_id)

        course = {
            "class_id": class_id,
            "course_code": values[2],
            "course_name": values[3],
            "course_type": values[4],
            "faculty_name": values[6],
            "slot": values[7],
        }

        assessments = []

        if index + 1 >= len(rows):
            raise InvalidAcademicData(
                "Assessment row missing"
            )

        nested_table = rows[index + 1].find("table")

        if nested_table is None:
            raise InvalidAcademicData(
                f"Assessment table missing at row {index}"
            )

        assessment_rows = get_rows(nested_table)

        if not assessment_rows:
            raise InvalidAcademicData(
                "Empty assessment table"
            )

        assessment_headers = [
            clean_text(cell)
            for cell in get_cells(assessment_rows[0])
        ]

        if assessment_headers[1:6] != [
            "Mark Title",
            "Max. Mark",
            "Weightage %",
            "Status",
            "Scored Mark"
        ]:
            raise InvalidAcademicData(
                "Unexpected assessment format"
            )

        for row in assessment_rows[1:]:

            cells = get_cells(row)

            if not cells:
                continue

            if len(cells) != 10:
                raise InvalidAcademicData(
                    f"Unexpected assessment row: "
                    f"{len(cells)} columns"
                )

            data = [
                clean_text(cell)
                for cell in cells
            ]

            assessment = {
                "title": data[1],
                "maximum_mark": parse_number(data[2]),
                "weightage_percent": parse_number(data[3]),
                "status": data[4],
                "scored_mark": parse_number(data[5]),
            }

            assessments.append(assessment)

        try:
            result = CourseMarks.model_validate({
                "course": course,
                "assessments": assessments,
            })

        except ValueError as exc:
            raise InvalidAcademicData(
                f"Invalid marks data at course row {index}"
            ) from exc

        courses.append(result)

    if not courses:
        raise InvalidAcademicData(
            "No courses found"
        )

    return courses