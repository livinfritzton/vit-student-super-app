import unittest
from types import SimpleNamespace
from fastapi import HTTPException
from sqlmodel import Session, SQLModel, create_engine
from app.academic.marks_html import parse_marks_html
from app.academic.errors import InvalidAcademicData
from app.academic.repository import AcademicRepository
from app.academic.schemas import AcademicSnapshot
from app.routers.academic_import import AcademicHTMLRequest, import_marks


def row(*values):
    return "<tr>" + "".join(f"<td>{v}</td>" for v in values) + "</tr>"


def page(score="42", repeat=1):
    head = row("#", "ClassNbr", "Course Code", "Course Title", "Type",
               "System", "Faculty", "Slot", "Mode")
    course = row(1, "TEST001", "CS101", "Programming", "Theory",
                 "Credit", "Example", "A1", "Regular")
    labels = row("#", "Mark Title", "Max. Mark", "Weightage %", "Status",
                 "Scored Mark", "Weighted", "Average", "Strength", "Remark")
    data = row(1, "CAT1", 50, "15%", "Posted", score, "", "", "", "")
    detail = row("<table>" + labels + data + "</table>")
    return '<table class="customTable">' + head + (course + detail) * repeat + "</table>"


class ParserTests(unittest.TestCase):
    def test_valid(self):
        course, = parse_marks_html(page())
        self.assertEqual(course.course.course_code, "CS101")
        mark, = course.assessments
        self.assertEqual((mark.title, mark.maximum_mark, mark.weightage_percent,
                          mark.scored_mark), ("CAT1", 50, 15, 42))

    def test_missing(self):
        for token in ["", "-", "--", "N/A", "NA"]:
            with self.subTest(token=token):
                self.assertIsNone(parse_marks_html(page(token))[0].assessments[0].scored_mark)

    def test_zero(self):
        self.assertEqual(parse_marks_html(page("0"))[0].assessments[0].scored_mark, 0)

    def test_malformed(self):
        for html in ["<p>Login</p>", page().replace("ClassNbr", "Other"),
                     page().replace("Mark Title", "Other"), page("abc")]:
            with self.subTest(html=html):
                with self.assertRaises(InvalidAcademicData):
                    parse_marks_html(html)

    def test_duplicate_class(self):
        with self.assertRaises(InvalidAcademicData):
            parse_marks_html(page(repeat=2))


class ImportTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        SQLModel.metadata.create_all(engine)
        self.session = Session(engine)
        self.addCleanup(self.session.close)
        self.repo = AcademicRepository(self.session)

    def submit(self, html, term="S1", student=1):
        body = AcademicHTMLRequest(semester_id=term, html=html)
        return import_marks(body, SimpleNamespace(id=student), self.session)

    def load(self, term="S1", student=1):
        return self.repo.load(student, term, "student_import")

    def test_reimport(self):
        first = self.submit(page())
        second = self.submit(page("43"))
        self.assertEqual(second["revision"], first["revision"] + 1)
        self.assertEqual(second["courses_imported"], 1)
        self.assertEqual(second["assessments_imported"], 1)
        course, = self.load().marks
        mark, = course.assessments
        self.assertEqual(mark.scored_mark, 43)

    def test_semesters(self):
        self.submit(page())
        self.submit(page("30"), "S2")
        self.assertEqual(self.load().marks[0].assessments[0].scored_mark, 42)
        self.assertEqual(self.load("S2").marks[0].assessments[0].scored_mark, 30)

    def test_student_isolation(self):
        self.submit(page())
        self.assertIsNone(self.load(student=2))

    def test_preserve_attendance(self):
        course = parse_marks_html(page())[0].course
        seed = AcademicSnapshot(semester_id="S1", source="student_import",
            attendance=[dict(course=course, attended=4, total=5)])
        self.repo.save(1, seed)
        self.submit(page())
        self.assertEqual(self.load().attendance, seed.attendance)

    def test_rejected_import_preserves_data(self):
        self.submit(page())
        before = self.load()
        with self.assertRaises(HTTPException) as caught:
            self.submit("<p>Not marks</p>")
        self.assertEqual(caught.exception.status_code, 422)
        self.assertEqual(self.load(), before)
