"""Read the sanitized VTOP Grade View export without writing to storage."""
from math import isfinite

from bs4 import BeautifulSoup

from app.academic.errors import InvalidAcademicData
from app.academic.schemas import CourseGrade

HEADERS = ["Sl.No.", "Course Code", "Course Title", "Course Type", "Credits",
           "Grading Type", "Grand Total", "Grade", "View Mark"]
PENDING = {"", "-", "--", "NA", "N/A", "PENDING", "NOT PUBLISHED", "NOT RELEASED"}


def _values(row, tag, count):
    cells = row.find_all(["th", "td"], recursive=False)
    if len(cells) != count or any(c.name != tag for c in cells):
        raise InvalidAcademicData("Unexpected grade table layout")
    return [" ".join(c.get_text(" ", strip=True).split()) for c in cells]


def parse_grades_html(html: str) -> list[CourseGrade]:
    soup = BeautifulSoup(html, "html.parser")
    tables = soup.find_all("table")
    if len(tables) != 1 or "vtopGrades" not in tables[0].get("class", []):
        raise InvalidAcademicData("Expected one vtopGrades table")
    rows = tables[0].find_all("tr")
    if len(rows) < 3 or _values(rows[0], "th", 9) != HEADERS:
        raise InvalidAcademicData("Missing grade rows or unexpected headers")
    if _values(rows[1], "th", 4) != ["L", "P", "J", "C"]:
        raise InvalidAcademicData("Unexpected credit headers")

    results = []
    seen = set()
    for number, row in enumerate(rows[2:], 1):
        values = _values(row, "td", 12)
        code, name, grade = values[1], values[2], values[10]
        if not code or not name:
            raise InvalidAcademicData(f"Missing course details at row {number}")
        if code.casefold() in seen:
            raise InvalidAcademicData(f"Repeated course code at row {number}")
        seen.add(code.casefold())
        if grade.upper() in PENDING:
            continue
        try:
            credits = float(values[7])
            if not isfinite(credits) or credits < 0:
                raise ValueError
        except ValueError as exc:
            raise InvalidAcademicData(f"Invalid credits at row {number}") from exc
        results.append(CourseGrade(course_code=code, course_name=name,
                                   credits=credits, grade=grade))
    if not results:
        raise InvalidAcademicData("No published grades found")
    return results
