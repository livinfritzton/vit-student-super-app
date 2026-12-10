import argparse
import sqlite3
from pathlib import Path
from datetime import datetime

from sqlmodel import Session, select

from app.database import engine
from app.models.student import StudentProfile, BusAssignment
from app.routers.transport import load_routes


ASSIGNMENTS = {
    "26BCE9001": (100, "KEELKATALAI", "6:50 AM"),
    "26BCE9002": (25, "UTI BANK", "6:45 AM"),
    "25BEC9003": (45, "KOLATHUR PERTOL BUNK", "6:30 AM"),
    "24BME9004": (60, "KOLAPAKKAM", "6:45 AM"),
    "23BCE9005": (80, "SSM NAGAR", "7:05 AM"),
    "23BCE9013": (15, "THORAIPAKKAM", "6:35 AM"),
}

DISPERSAL = "6:00 PM"


def backup_database():
    source = Path(engine.url.database).resolve()

    if not source.is_file():
        raise RuntimeError("Database file not found")

    folder = Path.home() / "Desktop" / "VITSS_Backups"
    folder.mkdir(parents=True, exist_ok=True)

    stamp = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
    target = folder / f"vitss_before_bus_seed_{stamp}.db"

    with sqlite3.connect(str(source)) as src:
        with sqlite3.connect(str(target)) as dst:
            src.backup(dst)

    print(f"[BACKUP] {target}")


def load_stop_data():
    root = Path(__file__).resolve().parents[3]

    path = root / "frontend/src/data/busRouteDetails.ts"

    content = path.read_text(encoding="utf-8-sig")
    raw = content.split("String.raw`", 1)[1].split("`", 1)[0]

    stops = set()

    for line in raw.strip().splitlines():
        number, route, bus_type, stop_no, name, time = line.split("|")

        stops.add((int(number), name.strip(), time.strip()))

    return stops


def main(apply=False):
    routes = load_routes()
    stops = load_stop_data()

    route_numbers = {
        int(route["route_no"])
        for route in routes
    }

    print("\n===== MY BUS ASSIGNMENT SEEDER =====")
    print("Mode:", "APPLY" if apply else "DRY RUN")

    with Session(engine) as session:
        students = session.exec(
            select(StudentProfile).where(
                StudentProfile.is_demo == True,
                StudentProfile.is_active == True
            )
        ).all()

        bus_students = {
            student.registration_number: student
            for student in students
            if student.student_type == "college_bus"
        }

        assert len(students) == 15
        assert set(bus_students) == set(ASSIGNMENTS)

        pending = []
        unchanged = 0

        for reg, (route, boarding, pickup) in ASSIGNMENTS.items():
            student = bus_students[reg]

            assert route in route_numbers
            assert (route, boarding, pickup) in stops

            assignment = session.get(BusAssignment, student.id)

            assert assignment is not None, reg
            assert assignment.route_number == route, reg

            desired = {
                "boarding_point": boarding,
                "pickup_time": pickup,
                "dispersal_time": DISPERSAL,
            }

            for field, value in desired.items():
                existing = getattr(assignment, field)

                if existing not in (None, "", value):
                    raise RuntimeError(
                        f"{reg}: existing {field} differs. "
                        "Refusing to overwrite."
                    )

            if all(
                getattr(assignment, field) == value
                for field, value in desired.items()
            ):
                unchanged += 1
                status = "UNCHANGED"
            else:
                pending.append((assignment, desired))
                status = "READY"

            print(
                f"[{status}] {reg} | "
                f"{student.name} | Route {route} | "
                f"{boarding} | {pickup} | {DISPERSAL}"
            )

        if apply and pending:
            backup_database()

            for assignment, desired in pending:
                for field, value in desired.items():
                    setattr(assignment, field, value)

                session.add(assignment)

            session.commit()

        print("\n===== SUMMARY =====")
        print(f"Bus students: {len(bus_students)}")
        print(f"Hostel/own transport students: {len(students)-len(bus_students)}")
        print(f"Pending updates: {len(pending)}")
        print(f"Already configured: {unchanged}")
        print(f"Updated: {len(pending) if apply else 0}")
        print("[PASS] All routes validated")
        print("[PASS] All boarding points and pickup times validated")
        print("[PASS] Only demo bus students targeted")
        print("[PASS] Existing conflicting assignments protected")

        if not apply:
            print("[PASS] Dry run complete. No database changes.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()

    main(args.apply)

