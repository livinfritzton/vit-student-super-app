import unittest
from types import SimpleNamespace
from unittest.mock import patch
from sqlmodel import Session, create_engine
from fastapi import HTTPException
from app.routers import academic_gpa as g
from app.academic.cgpa_html import HEADERS


def body(score):
    values = ([4, 4, score, 0, 1, 1] + [0]*5) if score else [0]*11
    html = '<table class="vtopCGPA"><tr>' + ''.join(f'<th>{h}</th>' for h in HEADERS)
    html += '</tr><tr>' + ''.join(f'<td>{x}</td>' for x in values) + '</tr></table>'
    return g.SummaryRequest(html=html)


class GPAIntegration(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        g.ImportedCumulative.__table__.create(engine)
        self.db = Session(engine)
        self.addCleanup(self.db.close)
        self.user = SimpleNamespace(id="one")

    def test_pending_then_published(self):
        self.assertEqual(g.upload(body(0), self.user, self.db)["status"], "awaiting_publication")
        self.assertEqual(g.upload(body(8.5), self.user, self.db)["revision"], 2)

    def test_preserve(self):
        g.upload(body(8.5), self.user, self.db)
        result = g.upload(body(0), self.user, self.db)
        self.assertFalse(result["saved"])
        self.assertEqual(result["cgpa"], 8.5)
        self.assertEqual(result["revision"], 1)

    def test_isolation(self):
        g.upload(body(8.5), self.user, self.db)
        self.assertEqual(g.summary(self.db, "two")["status"], "not_imported")

    def test_invalid(self):
        with self.assertRaises(HTTPException) as error:
            g.upload(body(11), self.user, self.db)
        self.assertEqual(error.exception.status_code, 422)

    @patch.object(g.AcademicRepository, "load")
    def test_semester(self, load):
        load.return_value = SimpleNamespace(grades=[
            SimpleNamespace(course_code=c, grade=c, credits=2) for c in "AB"])
        self.assertEqual(g.semester_gpa(" fall ", self.user, self.db)["provisional_sgpa"], 8.5)
        load.assert_called_once_with("one", "fall", "student_import")
