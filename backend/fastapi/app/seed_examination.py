import argparse
import json
import random
import sqlite3

from pathlib import Path
from datetime import datetime, timedelta, timezone, date

from sqlmodel import Session, select

from app.database import engine
from app.models.student import StudentProfile
from app.models.student_cgpa import StudentCGPAProfile
from app.models.student_timetable import StudentTimetableProfile

from app.models.student_examination import (
    StudentGradeProfile,
    StudentMarksProfile,
    StudentExamProfile,
)

from app.schemas.examination import (
    GradeUpdate,
    MarksUpdate,
    ExamUpdate,
)

POINTS = {
    "S": 10,
    "A": 9,
    "B": 8,
    "C": 7,
    "D": 6,
    "E": 5,
}

SEM1 = [
    ("Engineering Mathematics", 4),
    ("Engineering Physics", 4),
    ("Python Programming", 4),
    ("Basic Engineering", 4),
    ("Technical English", 3),
    ("Environmental Studies", 2),
]

BRANCH_SUBJECTS = {
    "BCE": [
        "Data Structures",
        "Database Management Systems",
        "Operating Systems",
        "Computer Networks",
        "Design and Analysis of Algorithms",
        "Software Engineering",
        "Computer Architecture",
        "Artificial Intelligence",
        "Machine Learning",
        "Theory of Computation",
        "Web Technologies",
        "Distributed Systems",
    ],
    "BEC": [
        "Digital Electronics",
        "Electronic Devices",
        "Signals and Systems",
        "Analog Circuits",
        "Communication Systems",
        "Microprocessors",
        "Embedded Systems",
        "Digital Signal Processing",
        "Control Systems",
        "VLSI Design",
        "Electromagnetic Theory",
        "Wireless Communication",
    ],
    "BME": [
        "Engineering Mechanics",
        "Thermodynamics",
        "Fluid Mechanics",
        "Manufacturing Technology",
        "Strength of Materials",
        "Machine Design",
        "Heat Transfer",
        "Dynamics of Machinery",
        "Industrial Engineering",
        "CAD and CAM",
        "Mechatronics",
        "Automobile Engineering",
    ],
}

NOW = datetime.now(timezone.utc).isoformat()
TODAY = date.today()


def make_grades(student, profile, rng):
    records = []

    subjects = BRANCH_SUBJECTS[student.branch_code]

    for sem in range(1, student.semester):
        if sem == 1:
            curriculum = SEM1
        else:
            offset = (sem - 2) * 2

            curriculum = [
                (subjects[offset % len(subjects)], 4),
                (subjects[(offset + 1) % len(subjects)], 4),
                (f"Applied Mathematics {sem}", 4),
                (f"Engineering Elective {sem}", 4),
                (f"Professional Skills {sem}", 3),
                (f"Humanities Elective {sem}", 2),
            ]

        for index, (title, credits) in enumerate(curriculum):
            records.append({
                "id": f"{student.id}-g-{sem}-{index}",
                "semester": f"Semester {sem}",
                "course_code": (
                    f"DEMO-{student.branch_code}-{sem}-{index+1}"
                ),
                "course_title": title,
                "course_type": "Theory Only",
                "credits": credits,
                "grade": "B",
                "faculty": f"Demo Faculty {index+1}",
                "published_date": None,
                "remark": "Synthetic academic record",
                "updated_at": NOW,
            })

    # Dynamic programming finds the nearest achievable
    # credit-weighted CGPA using valid letter grades.

    total_credits = sum(r["credits"] for r in records)
    target = profile.current_cgpa * total_credits

    states = {0: (0, [])}

    for record in records:
        next_states = {}

        preferred = rng.choices(
            list(POINTS),
            weights=[20, 35, 30, 10, 4, 1],
            k=1,
        )[0]

        for total, (cost, grades) in states.items():
            for grade, points in POINTS.items():
                new_total = total + points * record["credits"]

                new_cost = cost + (
                    points - POINTS[preferred]
                ) ** 2

                existing = next_states.get(new_total)

                if existing is None or new_cost < existing[0]:
                    next_states[new_total] = (
                        new_cost,
                        grades + [grade],
                    )

        states = next_states

    best = min(
        states,
        key=lambda total: (
            abs(total - target),
            states[total][0],
        ),
    )

    for record, grade in zip(records, states[best][1]):
        record["grade"] = grade

    return records, round(best / total_credits, 2), total_credits


def make_assessment(rng, identifier, title, maximum,
                    weight, ability, posted):

    score = None

    if posted:
        percentage = max(
            35,
            min(100, ability + rng.uniform(-12, 12)),
        )

        score = round(maximum * percentage / 100, 1)

    return {
        "id": identifier,
        "mark_title": title,
        "max_mark": maximum,
        "weightage_percent": weight,
        "status": "Published" if posted else "Pending",
        "scored_mark": score,
        "weightage_mark": (
            round(score / maximum * weight, 2)
            if score is not None else None
        ),
        "class_average": (
            round(maximum * rng.uniform(0.60, 0.78), 1)
            if posted else None
        ),
        "mark_posted_strength": (
            rng.randint(45, 65) if posted else None
        ),
        "remark": "Synthetic assessment",
    }


def make_current_records(student, timetable, cgpa, rng):
    courses = json.loads(timetable.courses_json)

    marks = []
    exams = []

    semester = f"Semester {student.semester}"

    ability = min(95, cgpa * 10 - 3)

    exam_index = 0

    for index, course in enumerate(courses):
        if not course.get("credits"):
            continue

        lab = course["type"] == "Lab"

        class_id = f"DEMO-{student.registration_number}-{index+1}"

        prefix = f"{student.id}-m-{index}"

        if lab:
            assessments = [
                ("PAT1", 30, 15, True),
                ("PAT2", 30, 15, True),
                ("PAT3", 30, 15, False),
                ("PAT4", 30, 15, False),
                ("Lab FAT", 50, 40, False),
            ]
        else:
            assessments = [
                ("CAT1", 50, 15, True),
                ("CAT2", 50, 15, False),
                ("DA1", 10, 10, True),
                ("DA2", 10, 10, False),
                ("DA3", 10, 10, False),
                ("FAT", 100, 40, False),
            ]

        course_type = "Lab Only" if lab else "Theory Only"

        marks.append({
            "id": prefix,
            "semester": semester,
            "class_number": class_id,
            "course_code": course["code"],
            "course_title": course["name"],
            "course_type": course_type,
            "course_system": "ACE",
            "faculty": course["faculty"],
            "slot": "+".join(course["slots"]),
            "course_mode": "Regular",
            "assessments": [
                make_assessment(
                    rng,
                    f"{prefix}-{i}",
                    title,
                    maximum,
                    weight,
                    ability,
                    posted,
                )
                for i, (title, maximum, weight, posted)
                in enumerate(assessments)
            ],
            "updated_at": NOW,
        })

        exam_types = (
            ["Lab FAT"] if lab
            else ["CAT2", "FAT"]
        )

        for exam_type in exam_types:
            start = TODAY + timedelta(
                days=21 if exam_type == "CAT2" else 65
            )

            exam_date = start + timedelta(days=exam_index // 2)

            while exam_date.weekday() >= 5:
                exam_date += timedelta(days=1)

            morning = exam_index % 2 == 0

            exams.append({
                "id": f"{student.id}-e-{index}-{exam_type}",
                "semester": semester,
                "exam_type": exam_type,
                "course_code": course["code"],
                "course_title": course["name"],
                "course_type": course_type,
                "class_id": class_id,
                "slot": "+".join(course["slots"]),
                "exam_date": exam_date.isoformat(),
                "exam_session": "FN" if morning else "AN",
                "reporting_time": "09:00" if morning else "13:00",
                "start_time": "09:30" if morning else "13:30",
                "end_time": (
                    ("12:30" if morning else "16:30")
                    if exam_type == "FAT"
                    else ("11:00" if morning else "15:00")
                ),
                "venue": "Demo examination venue",
                "seat_location": None,
                "seat_number": None,
                "source": "manual",
                "updated_at": NOW,
            })

            exam_index += 1

    # Resolve any same-student exam timing collisions.

    occupied = set()

    for exam in exams:
        day = date.fromisoformat(exam["exam_date"])
        key = (day, exam["start_time"])

        while key in occupied or day.weekday() >= 5:
            day += timedelta(days=1)
            key = (day, exam["start_time"])

        occupied.add(key)
        exam["exam_date"] = day.isoformat()

    return marks, exams


def validate(records, schema):
    validated = schema(
        revision=0,
        records=records,
    )

    return [
        record.model_dump(mode="json")
        for record in validated.records
    ]


def main():
    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--apply",
        action="store_true",
    )

    args = parser.parse_args()

    if args.apply:
        backup_dir = Path.home() / "Desktop" / "VITSS_Backups"
        backup_dir.mkdir(parents=True, exist_ok=True)

        stamp = datetime.now().strftime("%Y%m%d_%H%M%S_%f")

        backup = backup_dir / f"vitss_before_exam_seed_{stamp}.db"

        db_path = Path("vit_student_super_app.db")

        if not db_path.is_file():
            raise RuntimeError("Database not found.")

        with sqlite3.connect(db_path) as source:
            with sqlite3.connect(backup) as destination:
                source.backup(destination)

        print(f"[PASS] Backup: {backup}")

    totals = [0, 0, 0]
    processed = 0
    skipped = 0

    with Session(engine) as session:
        students = session.exec(
            select(StudentProfile)
            .where(
                StudentProfile.is_demo == True,
                StudentProfile.is_active == True,
            )
            .order_by(StudentProfile.registration_number)
        ).all()

        assert len(students) == 15, (
            f"Expected 15 demo students, found {len(students)}"
        )

        print()
        print("REGISTRATION | GRADES | MARKS | EXAMS | CGPA")
        print("-" * 72)

        for student in students:
            models = [
                StudentGradeProfile,
                StudentMarksProfile,
                StudentExamProfile,
            ]

            if any(
                session.get(model, student.id) is not None
                for model in models
            ):
                print(f"[SKIP] {student.registration_number}")
                skipped += 1
                continue

            profile = session.get(
                StudentCGPAProfile, student.id
            )

            timetable = session.get(
                StudentTimetableProfile, student.id
            )

            assert profile is not None
            assert timetable is not None

            rng = random.Random(
                student.registration_number + "-examination-v1"
            )

            grades, cgpa, credits = make_grades(
                student, profile, rng
            )

            assert credits == profile.completed_credits, (
                student.registration_number,
                credits,
                profile.completed_credits,
            )

            marks, exams = make_current_records(
                student, timetable, cgpa, rng
            )

            grades = validate(grades, GradeUpdate)
            marks = validate(marks, MarksUpdate)
            exams = validate(exams, ExamUpdate)

            assert grades and marks and exams

            print(
                f"{student.registration_number} | "
                f"{len(grades):3} | "
                f"{len(marks):3} | "
                f"{len(exams):3} | "
                f"{profile.current_cgpa:.2f} -> {cgpa:.2f}"
            )

            for i, records in enumerate([grades, marks, exams]):
                totals[i] += len(records)

                if args.apply:
                    session.add(
                        models[i](
                            student_id=student.id,
                            records_json=json.dumps(
                                records,
                                ensure_ascii=False,
                                allow_nan=False,
                            ),
                            revision=1,
                        )
                    )

            if args.apply:
                profile.current_cgpa = cgpa
                session.add(profile)

            processed += 1

        if args.apply:
            session.commit()

        print("-" * 72)
        print(f"Students processed: {processed}")
        print(f"Students skipped: {skipped}")
        print(f"Grade records: {totals[0]}")
        print(f"Course mark records: {totals[1]}")
        print(f"Exam entries: {totals[2]}")

        if args.apply:
            print("[PASS] Academic records saved")
        else:
            print("[PASS] Dry run completed")
            print("[PASS] No database records modified")


if __name__ == "__main__":
    main()
