"""Standalone parser for the two-table VTOP export. No network or DB access."""
import re
from bs4 import BeautifulSoup


def parse_timetable_html(html):
    soup = BeautifulSoup(html, "html.parser")

    def rows(selector):
        tables = soup.select(selector)
        if len(tables) != 1:
            raise ValueError("Expected one " + selector)
        return [[c.get_text(" ", strip=True) for c in r.find_all(["td", "th"], recursive=False)]
                for r in tables[0].find_all("tr")]

    courses, lookup = [], {}
    for row in rows("table.vtopCourses")[1:]:
        if row and row[0].startswith("Total Number"):
            continue
        serial, title, units, cid, location, faculty = row
        code, desc = title.split(" - ", 1)
        name, typ = desc.rsplit("(", 1)
        slots, venue = location.split(" - ", 1)
        course = dict(course_code=code, course_name=name.strip(), class_id=cid,
                      course_type=typ.rstrip(")").strip(), credits=float(units.split()[-1]),
                      faculty_name=faculty.split(" - ")[0], venue=venue, slot=slots)
        courses.append(course)
        if slots != "NIL":
            for slot in slots.split("+"):
                key = (slot.strip(), code)
                if key in lookup:
                    raise ValueError("Ambiguous registration")
                lookup[key] = course

    grid = rows("table.vtopTimetable")
    if len(grid) != 18 or any(len(r) != 15-i%2 for i,r in enumerate(grid)):
        raise ValueError("Unsupported weekly grid")
    sessions, seen = [], set()
    for d, day in enumerate("MON TUE WED THU FRI SAT SUN".split()):
        for k, kind in enumerate(("THEORY", "LAB")):
            row = grid[4+2*d+k]
            if row[:-13] != ([day, kind] if not k else [kind]) or grid[2*k][0] != kind:
                raise ValueError("Unexpected timetable labels")
            for j, cell in enumerate(row[-13:]):
                if "-" not in cell or cell == "-":
                    continue
                slot, code, detail = cell.split("-", 2)
                key = (slot, code)
                if key not in lookup:
                    raise ValueError("Unmatched scheduled slot: " + slot)
                seen.add(key)
                course = lookup[key]
                start, end = [r[-13+j] for r in grid[2*k:2*k+2]]
                if not all(re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d", t) for t in (start,end)) or start >= end:
                    raise ValueError("Invalid period")
                last = sessions[-1] if sessions else None
                if (kind == "LAB" and last and last["day"] == day and last["kind"] == kind
                        and last["class_id"] == course["class_id"] and last["end_time"] == start):
                    last["end_time"] = end
                    last["slot"] += "+" + slot
                else:
                    sessions.append(dict(course, day=day, kind=kind, slot=slot,
                                         start_time=start, end_time=end))
    if not seen or seen != set(lookup):
        raise ValueError("Incomplete schedule")
    sessions.sort(key=lambda x: ("MON TUE WED THU FRI SAT SUN".index(x["day"]), x["start_time"]))
    return {"courses": courses, "sessions": sessions}


if __name__ == "__main__":
    import sys
    from pathlib import Path
    data = parse_timetable_html(Path(sys.argv[1]).read_text(encoding="utf-8"))
    print("Registrations:", len(data["courses"]), "Sessions:", len(data["sessions"]))
    for item in data["sessions"]:
        print(*(item[k] for k in ("day", "start_time", "end_time", "course_code", "slot", "venue")))
