import unittest
from types import SimpleNamespace
from unittest.mock import patch
from fastapi import HTTPException
from app.routers import academic_import as api
from app.academic.schemas import AcademicSnapshot, CGPASnapshot, CourseMarks, AcademicCourse, AttendanceSnapshot


def export(*rows):
    def row(tag, values):
        return '<tr>' + ''.join(f'<{tag}>{v}</{tag}>' for v in values) + '</tr>'
    header = row('th', 'Sl.No.|Course Code|Course Title|Course Type|Credits|Grading Type|Grand Total|Grade|View Mark'.split('|'))
    data = ''.join(row('td', [i, code, 'Example', 'Theory', 0, 0, 0, credits, '', '', grade, ''])
                   for i, (code, credits, grade) in enumerate(rows, 1))
    return '<table class="vtopGrades">' + header + row('th', 'LPJC') + data + '</table>'


A = ('ABC101', 2, 'A')
B = ('DEF102', 1.5, 'S')


class GradeImportTests(unittest.TestCase):
    def setUp(self):
        mock = patch.object(api, 'AcademicRepository')
        self.repo = mock.start().return_value
        self.addCleanup(mock.stop)
        self.repo.load.return_value = None
        self.repo.save.return_value = SimpleNamespace(revision=1)

    def send(self, *rows, semester='FALL', html=None):
        request = api.AcademicHTMLRequest(semester_id=semester, html=html or export(*rows))
        result = api.import_grades(request, SimpleNamespace(id='student1'), object())
        self.snapshot = self.repo.save.call_args.args[1]
        self.repo.load.return_value = self.snapshot
        return result

    def reject(self, *rows, **kw):
        with self.assertRaises(HTTPException) as error:
            self.send(*rows, **kw)
        self.assertEqual(error.exception.status_code, 422)
        self.repo.save.assert_not_called()

    def test_decimal_credits(self):
        self.assertEqual(self.send(A, B)['total_credits'], 3.5)

    def test_scope(self):
        self.send(A, semester=' FALL ')
        self.repo.load.assert_called_once_with('student1', 'FALL', 'student_import')
        self.repo.save.assert_called_once_with('student1', self.snapshot)
        self.assertEqual(self.snapshot.semester_id, 'FALL')

    def test_partial_update(self):
        self.send(A)
        result = self.send(B)
        self.assertEqual((result['courses_imported'], result['total_courses']), (1, 2))
        self.assertEqual({g.course_code for g in self.snapshot.grades}, {A[0], B[0]})

    def test_repeat(self):
        self.send(A)
        self.assertEqual(self.send(A)['total_courses'], 1)

    def test_correction(self):
        self.send(A)
        self.send(('abc101', 2, 'S'))
        self.assertEqual([g.grade for g in self.snapshot.grades], ['S'])

    def test_preserve_other_records(self):
        course = AcademicCourse(course_code='ABC101', course_name='Example', course_type='Theory', class_id='C1')
        previous = AcademicSnapshot(semester_id='FALL', source='student_import',
            attendance=[AttendanceSnapshot(course=course, attended=3, total=4)],
            marks=[CourseMarks(course=course)], cgpa=CGPASnapshot(cgpa=8.5))
        self.repo.load.return_value = previous
        self.send(A)
        skip = {'grades', 'synced_at'}
        self.assertEqual(previous.model_dump(exclude=skip), self.snapshot.model_dump(exclude=skip))

    def test_pending(self):
        self.send(A, ('XYZ', 2, 'PENDING'))
        self.assertEqual([g.grade for g in self.snapshot.grades], ['A'])

    def test_all_pending(self):
        self.reject(('XYZ', 2, '-'))

    def test_duplicates(self):
        self.reject(A, ('abc101', 2, 'B'))

    def test_credits(self):
        for value in ['nan', 'inf', '-1', 'bad']:
            with self.subTest(value=value):
                self.reject(('XYZ', value, 'A'))

    def test_invalid_html(self):
        self.reject(html='<table></table>')

    def test_blank_semester(self):
        self.reject(A, semester='  ')
