from app.models.academic_snapshot import StudentAcademicSnapshot
from app.models.student_examination import (
    StudentGradeProfile,
    StudentMarksProfile,
    StudentExamProfile,
)
from app.models.student_timetable import StudentTimetableProfile
from app.models.student_cgpa import StudentCGPAProfile
from app.models.student_attendance import StudentAttendanceCourse, StudentAttendanceEntry
from app.models.student import StudentProfile, BusAssignment, HostelAssignment
from app.models.forum import ForumPost, ForumReply, ForumVote, ForumBookmark, ForumReport
from app.models.timetable import TimetableProfile
from pathlib import Path
from sqlmodel import SQLModel, create_engine, Session

from app.models import Place, CampusRecord, CampusTimingUpdate
from app.models.cgpa import CGPAProfile
from app.models.attendance import AttendanceCourse, AttendanceEntry

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "vit_student_super_app.db"

DATABASE_URL = f"sqlite:///{DB_PATH.as_posix()}"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
    echo=False
)


def create_db_and_tables():
    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session
