from bs4 import BeautifulSoup

from app.academic.errors import InvalidAcademicData


def parse_attendance_html(html: str) -> list[dict]:
    soup = BeautifulSoup(html, "html.parser")

    for table in soup.find_all("table"):
        rows = table.find_all("tr")

        header_index = None

        for index, row in enumerate(rows):
            text = row.get_text(" ", strip=True).lower()

            if all(field in text for field in (
                "course detail",
                "class detail",
                "total classes",
            )):
                header_index = index
                break

        if header_index is None:
            continue

        records = []

        for row in rows[header_index + 1:]:
            cells = [
                cell.get_text(" ", strip=True)
                for cell in row.find_all(
                    ["td", "th"], recursive=False
                )
            ]

            if len(cells) < 9:
                continue

            course = cells[2].split(" - ", 2)
            details = cells[3].split(" - ", 2)

            if len(course) != 3 or len(details) != 3:
                raise InvalidAcademicData(
                    "Unexpected course format"
                )

            try:
                attended = int(cells[5])
                total = int(cells[6])

                if not 0 <= attended <= total:
                    raise ValueError("Invalid counts")

                records.append({
                    "courseCode": course[0],
                    "courseTitle": course[1],
                    "courseType": course[2],
                    "classId": details[0],
                    "slotName": details[1],
                    "slotVenue": details[2],
                    "faculty": cells[4],
                    "attendedClasses": attended,
                    "totalClasses": total,
                    "attendancePercentage": cells[7],
                })

            except ValueError as exc:
                raise InvalidAcademicData(
                    "Invalid attendance counts"
                ) from exc

        if records:
            return records

    raise InvalidAcademicData(
        "Attendance table not found"
    )