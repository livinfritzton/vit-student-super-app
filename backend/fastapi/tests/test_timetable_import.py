import unittest
from types import SimpleNamespace
from fastapi import HTTPException
from sqlmodel import Session, create_engine
from app.models.academic_snapshot import StudentAcademicSnapshot
from app.routers import academic_import as api

KEY = "CH20262705"


def row(values):
    return "<tr>" + "".join(f"<td>{v}</td>" for v in values) + "</tr>"


def fixture():
    html = '<table class="vtopCourses"><tr></tr>' + row([
        1, "CS101 - Example ( Lab )", "0 0 2 0 1", KEY+"123", "L1+L2 - R1", "Teacher - Dept"])
    html += '</table><table class="vtopTimetable">'
    for kind in ("THEORY", "LAB"):
        html += row([kind, "Start", "08:00", "08:50"] + ["-"]*11)
        html += row(["End", "08:50", "09:40"] + ["-"]*11)
    for day in "MON TUE WED THU FRI SAT SUN".split():
        html += row([day, "THEORY"] + ["-"]*13)
        cells = ["-"]*13
        if day == "MON":
            cells[:2] = ["L1-CS101-ELA-R1-ALL", "L2-CS101-ELA-R1-ALL"]
        html += row(["LAB"] + cells)
    return html + "</table>"


class TimetableTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        StudentAcademicSnapshot.__table__.create(engine)
        self.db = Session(engine)
        self.addCleanup(self.db.close)
        self.repo = api.AcademicRepository(self.db)

    def send(self, html=None, key=KEY, user="one"):
        body = api.AcademicHTMLRequest(semester_id=key, html=html or fixture())
        return api.import_timetable(body, SimpleNamespace(id=user), self.db)

    def load(self, user="one"):
        return self.repo.load(user, KEY, "student_import")

    def test_lab(self):
        self.assertEqual(self.send()["sessions_imported"], 1)
        self.db.expunge_all()
        entry, = self.load().timetable
        self.assertEqual((entry.course.slot, entry.end_time, entry.venue), ("L1+L2", "09:40", "R1"))

    def test_repeat(self):
        self.send()
        result = self.send()
        self.assertEqual((result["saved"], result["revision"]), (False, 1))

    def test_users(self):
        self.send()
        self.assertIsNone(self.load("two"))

    def test_semesters(self):
        self.send()
        self.assertIsNone(self.repo.load("one", "CH20262701", "student_import"))

    def test_reject(self):
        for key in (" ", "CH20262701"):
            with self.assertRaises(HTTPException) as err:
                self.send(key=key)
            self.assertEqual(err.exception.status_code, 422)
        self.assertIsNone(self.load())

    def test_invalid_preserves(self):
        self.send()
        before = self.load()
        for html in ("bad", fixture().replace("L2-CS101-ELA-R1-ALL", "-")):
            with self.assertRaises(HTTPException):
                self.send(html)
            self.assertEqual(self.load(), before)

    def test_replace(self):
        self.send()
        self.send(fixture().replace("R1", "R2"))
        self.assertEqual([e.venue for e in self.load().timetable], ["R2"])

    def test_preserve(self):
        old = api.AcademicSnapshot(semester_id=KEY, source="student_import",
            grades=[dict(course_code="X", course_name="Example", credits=2, grade="A")])
        self.repo.save("one", old)
        self.send()
        self.assertEqual(self.load().grades, old.grades)
