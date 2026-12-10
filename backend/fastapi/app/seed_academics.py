import argparse
import json
import random

from sqlmodel import Session, select

from app.database import engine, create_db_and_tables
from app.models.student import StudentProfile
from app.models.student_timetable import StudentTimetableProfile
from app.models.student_cgpa import StudentCGPAProfile
from app.models.student_attendance import StudentAttendanceCourse
from app.schemas.timetable import TimetableUpdate
from app.seed_students import STUDENTS


# Synthetic curriculum templates.
# Format: name, theory credits, laboratory credits.
CURRICULA = {
    ("BCE", 2): [
        ("Applied Chemistry", 4, 1),
        ("Computation Structures", 3, 1),
        ("Structured and Object-Oriented Programming", 3, 1),
        ("Probability and Statistics", 4, 1),
        ("Spanish I", 2, 0),
        ("India Studies", 1, 0),
        ("Ethics and Values", 2, 0),
        ("Science Fiction", 3, 0),
    ],

    ("BCE", 4): [
        ("Design and Analysis of Algorithms", 3, 1),
        ("Operating Systems", 3, 1),
        ("Database Management Systems", 3, 1),
        ("Computer Networks", 3, 1),
        ("Theory of Computation", 3, 0),
        ("Software Engineering", 3, 0),
        ("Open Elective", 2, 0),
    ],

    ("BCE", 6): [
        ("Artificial Intelligence", 3, 0),
        ("Machine Learning", 3, 1),
        ("Compiler Design", 3, 1),
        ("Cloud Computing", 3, 0),
        ("Information Security", 3, 0),
        ("Professional Elective", 3, 0),
        ("Software Development Project", 2, 2),
    ],

    ("BCE", 8): [
        ("Capstone Project", 0, 12),
        ("Advanced Professional Elective", 3, 0),
        ("Distributed Systems", 3, 0),
        ("Open Elective", 3, 0),
    ],

    ("BEC", 2): [
        ("Applied Chemistry", 3, 1),
        ("Probability and Statistics", 4, 0),
        ("Structured Programming", 3, 1),
        ("Digital Logic Design", 3, 1),
        ("Circuit Theory", 3, 1),
        ("Foreign Language", 2, 0),
        ("Ethics and Values", 2, 0),
        ("India Studies", 1, 0),
    ],

    ("BEC", 4): [
        ("Analog Electronics", 3, 1),
        ("Signals and Systems", 4, 0),
        ("Digital Communication", 3, 1),
        ("Microprocessors and Microcontrollers", 3, 1),
        ("Electromagnetic Theory", 3, 0),
        ("Control Systems", 3, 0),
        ("Open Elective", 2, 0),
    ],

    ("BME", 6): [
        ("Heat Transfer", 3, 1),
        ("Design of Machine Elements", 4, 0),
        ("CAD and CAM", 3, 1),
        ("Finite Element Analysis", 3, 0),
        ("Industrial Engineering", 3, 0),
        ("Robotics", 2, 1),
        ("Professional Elective", 3, 0),
    ],
}


THEORY_GRID = [
    ["A1","F1","D1","TB1","TG1","S11",
     "A2","F2","D2","TB2","TG2","S3"],

    ["B1","G1","E1","TC1","TAA1","",
     "B2","G2","E2","TC2","TAA2","S1"],

    ["C1","A1","F1","TD1","TBB1","",
     "C2","A2","F2","TD2","TBB2","S4"],

    ["D1","B1","G1","TE1","TCC1","",
     "D2","B2","G2","TE2","TCC2","S2"],

    ["E1","C1","TA1","TF1","TDD1","S15",
     "E2","C2","TA2","TF2","TDD2",""],
]

THEORY_STARTS = [
    480, 535, 590, 645, 700, 755,
    840, 895, 950, 1005, 1060, 1115,
]

LAB_STARTS = [
    480, 530, 590, 640, 700, 750,
    840, 890, 950, 1000, 1060, 1110,
]

COLORS = [
    "#2563EB", "#16A34A", "#9333EA",
    "#EA580C", "#0891B2", "#DB2777",
    "#4F46E5", "#CA8A04",
]

THEORY = {}
LAB = {}

for day, row in enumerate(THEORY_GRID):
    for period, slot in enumerate(row):
        if slot:
            start = THEORY_STARTS[period]
            THEORY.setdefault(slot, []).append(
                (day, start, start + 50)
            )

    for period, start in enumerate(LAB_STARTS):
        number = (
            day * 6
            + period % 6
            + (30 if period >= 6 else 0)
            + 1
        )

        LAB[f"L{number}"] = [
            (day, start, start + 50)
        ]


def sessions_for(slots, course_type):
    mapping = THEORY if course_type == "Theory" else LAB

    return [
        interval
        for slot in slots
        for interval in mapping[slot]
    ]


def overlaps(first, second):
    return any(
        a[0] == b[0]
        and a[1] < b[2]
        and b[1] < a[2]
        for a in first
        for b in second
    )


def theory_options(credits):
    from itertools import combinations

    primary = [
        slot for slot in THEORY
        if len(THEORY[slot]) == 2
    ]

    single = [
        slot for slot in THEORY
        if len(THEORY[slot]) == 1
    ]

    options = []

    if credits <= 2:
        options = [
            list(combo)
            for combo in combinations(single, credits)
        ]

        if credits == 2:
            options.extend([[slot] for slot in primary])

    elif credits in (3, 4):
        options = [
            [base, *extra]
            for base in primary
            for extra in combinations(single, credits - 2)
        ]

    return options


def lab_options(credits):
    # One contiguous two-period block per lab credit.
    # Large capstone projects use a demo supervision block,
    # rather than treating all project credits as class hours.
    blocks = []

    for day in range(5):
        for offset in (0, 30):
            for period in (0, 2, 4):
                first = day * 6 + offset + period + 1

                blocks.append([
                    f"L{first}",
                    f"L{first + 1}",
                ])

    if credits >= 10:
        return blocks

    if credits == 1:
        return blocks

    from itertools import combinations

    return [
        [slot for block in combo for slot in block]
        for combo in combinations(blocks, credits)
    ]


def build_timetable(student):
    key = (student.branch_code, student.semester)

    if key not in CURRICULA:
        raise ValueError(f"Missing curriculum: {key}")

    rng = random.Random(student.registration_number)
    curriculum = CURRICULA[key]

    components = []

    for index, (name, theory, lab) in enumerate(curriculum):
        group = f"demo-{student.semester}-{index + 1}"

        code = (
            f"DEMO-{student.branch_code}"
            f"{student.semester}{index + 1:02d}"
        )

        for kind, credits in (
            ("Theory", theory),
            ("Lab", lab),
        ):
            if not credits:
                continue

            options = (
                theory_options(credits)
                if kind == "Theory"
                else lab_options(credits)
            )

            valid = []

            for slots in options:
                intervals = sessions_for(slots, kind)

                if student.student_type == "college_bus":
                    if any(end > 1080 for _, _, end in intervals):
                        continue

                if any(
                    overlaps([a], [b])
                    for i, a in enumerate(intervals)
                    for b in intervals[i + 1:]
                ):
                    continue

                valid.append((slots, intervals))

            rng.shuffle(valid)

            components.append({
                "id": f"{group}-{kind.lower()}",
                "groupId": group,
                "name": name,
                "code": code,
                "faculty": f"Demo Faculty {rng.randint(1, 40):02d}",
                "room": (
                    f"DEMO AB{rng.randint(1, 4)}-"
                    f"{rng.randint(1, 4)}{rng.randint(1, 20):02d}"
                ),
                "type": kind,
                "credits": credits,
                "color": COLORS[index % len(COLORS)],
                "options": valid,
            })

    components.sort(key=lambda c: len(c["options"]))

    occupied = []
    result = []
    nodes = 0

    def solve(index):
        nonlocal nodes

        nodes += 1

        if nodes > 500000:
            raise RuntimeError("Scheduling search limit exceeded.")

        if index == len(components):
            return True

        component = components[index]

        for slots, intervals in component["options"]:
            if overlaps(occupied, intervals):
                continue

            course = {
                key: value
                for key, value in component.items()
                if key != "options"
            }

            course["slots"] = slots

            result.append(course)
            occupied.extend(intervals)

            if solve(index + 1):
                return True

            result.pop()
            del occupied[-len(intervals):]

        return False

    if not solve(0):
        raise RuntimeError(
            f"No clash-free timetable: {student.registration_number}"
        )

    result.sort(key=lambda c: (c["groupId"], c["type"] != "Theory"))

    validated = TimetableUpdate(
        revision=0,
        courses=result,
    )

    courses = [
        course.model_dump(exclude_none=True)
        for course in validated.courses
    ]

    credits = sum(course["credits"] for course in courses)

    assert 20 < credits <= 27

    intervals = []

    for course in courses:
        current = sessions_for(course["slots"], course["type"])

        assert not overlaps(intervals, current)

        intervals.extend(current)

    return courses


def seed_academics(apply=False):
    allowed = {item[0] for item in STUDENTS}

    with Session(engine) as session:
        students = session.exec(
            select(StudentProfile).where(
                StudentProfile.is_demo == True,
                StudentProfile.is_active == True,
            )
        ).all()

        students = [
            student for student in students
            if student.registration_number in allowed
        ]

        students.sort(key=lambda s: s.registration_number)

        assert len(students) == 15

        plans = []

        for student in students:
            assert student.semester == student.year * 2
            assert student.branch_code == student.registration_number[2:5]

            existing = session.get(
                StudentTimetableProfile, student.id
            )

            if existing is not None:
                print(
                    f"[SKIP] {student.registration_number}: "
                    "Existing timetable preserved"
                )
                continue

            courses = build_timetable(student)
            credits = sum(c["credits"] for c in courses)

            print(
                f"[PASS] {student.registration_number} | "
                f"{student.branch_code} | "
                f"Year {student.year} | "
                f"Sem {student.semester} | "
                f"{credits:g} credits | "
                f"{len(courses)} components | 0 clashes"
            )

            plans.append((student, courses))

        if not apply:
            print(f"\n[PASS] Dry run: {len(plans)} schedules validated")
            print("[PASS] No academic records modified")
            return

        for student, courses in plans:
            rng = random.Random(student.registration_number)

            session.add(
                StudentTimetableProfile(
                    student_id=student.id,
                    courses_json=json.dumps(courses),
                    revision=1,
                )
            )

            if session.get(StudentCGPAProfile, student.id) is None:
                cgpa = round(rng.uniform(7.5, 9.6), 2)

                session.add(
                    StudentCGPAProfile(
                        student_id=student.id,
                        current_cgpa=cgpa,
                        completed_credits=(student.semester - 1) * 21,
                        target_cgpa=min(10, round(cgpa + 0.4, 2)),
                    )
                )

            attendance = session.exec(
                select(StudentAttendanceCourse).where(
                    StudentAttendanceCourse.student_id == student.id
                )
            ).first()

            if attendance is None:
                for course in courses:
                    if course["credits"] >= 10:
                        continue

                    total = rng.randint(8, 24)
                    attended = total - rng.randint(0, total // 5)

                    session.add(
                        StudentAttendanceCourse(
                            student_id=student.id,
                            course_name=course["name"],
                            course_code=course["code"],
                            course_type=course["type"],
                            slot="+".join(course["slots"]),
                            initial_attended=attended,
                            initial_total=total,
                            target=75,
                            source="manual",
                        )
                    )

        session.commit()

        print(f"\n[PASS] Created {len(plans)} academic profiles")
        print("[PASS] Existing records preserved")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--apply",
        action="store_true",
        help="Write validated synthetic academic records",
    )

    args = parser.parse_args()

    if args.apply:
        create_db_and_tables()

    seed_academics(apply=args.apply)