import argparse
import sqlite3
from pathlib import Path
from datetime import datetime

from sqlmodel import Session, select

from app.database import engine
from app.models.student import (
    StudentProfile,
    HostelAssignment,
    BusAssignment,
)

ASSIGNMENTS = {
    "26BCE9006": ("A", "204", 2, "2-bed AC", "Non-Veg"),
    "25BEC9007": ("B", "312", 3, "3-bed AC", "Veg"),
    "25BCE9008": ("C", "208", 2, "4-bed AC", "Special"),
    "24BME9009": ("D", "405", 4, "2-bed AC", "Non-Veg"),
    "26BCE9010": ("E", "306", 3, "3-bed AC", "Special"),
    "25BCE9011": ("F", "215", 2, "4-bed Non-AC", "Veg"),
    "24BCE9014": ("D", "302", 3, "2-bed Non-AC", "Non-Veg"),
}

ROOM_TYPES = {
    "A": [2, 3, 4],
    "B": [2, 3, 4],
    "C": [2, 4],
    "D": [2, 3, 4],
    "E": [2, 3, 4],
    "F": [2, 3, 4],
}


def backup_database():
    source = Path(engine.url.database).resolve()

    if not source.is_file():
        raise RuntimeError("Database not found")

    folder = Path.home() / "Desktop" / "VITSS_Backups"
    folder.mkdir(parents=True, exist_ok=True)

    stamp = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
    target = folder / f"vitss_before_hostel_seed_{stamp}.db"

    with sqlite3.connect(str(source)) as src:
        with sqlite3.connect(str(target)) as dst:
            src.backup(dst)

    print(f"[BACKUP] {target}")


def main(apply=False):
    print("\n===== HOSTEL ASSIGNMENT SEEDER =====")
    print("Mode:", "APPLY" if apply else "DRY RUN")

    with Session(engine) as session:
        students = session.exec(
            select(StudentProfile).where(
                StudentProfile.is_demo == True,
                StudentProfile.is_active == True
            )
        ).all()

        hostellers = {
            s.registration_number: s
            for s in students
            if s.student_type == "hosteller"
        }

        assert len(students) == 15
        assert len(hostellers) == 7
        assert set(hostellers) == set(ASSIGNMENTS)

        pending = []
        unchanged = 0
        occupied = set()

        for reg, values in ASSIGNMENTS.items():
            block, room, floor, room_type, mess = values
            student = hostellers[reg]

            assignment = session.get(
                HostelAssignment, student.id
            )

            assert assignment is not None, reg
            assert assignment.hostel_block == block, reg

            assert session.get(
                BusAssignment, student.id
            ) is None, reg

            assert block in ROOM_TYPES
            assert int(room_type.split("-")[0]) in ROOM_TYPES[block]
            assert int(room) // 100 == floor
            assert mess in ("Veg", "Non-Veg", "Special")

            assert (block, room) not in occupied
            occupied.add((block, room))

            desired = {
                "room_number": room,
                "floor": floor,
                "room_type": room_type,
                "mess_type": mess,
            }

            for field, value in desired.items():
                existing = getattr(assignment, field)

                if existing not in (None, "", value):
                    raise RuntimeError(
                        f"{reg}: conflicting {field}. "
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
                f"[{status}] {reg} | {student.name} | "
                f"Block {block} | Room {room} | "
                f"Floor {floor} | {room_type} | {mess}"
            )

        for student in students:
            if student.student_type != "hosteller":
                assert session.get(
                    HostelAssignment, student.id
                ) is None

        if apply and pending:
            backup_database()

            for assignment, desired in pending:
                for field, value in desired.items():
                    setattr(assignment, field, value)

                session.add(assignment)

            session.commit()

        print("\n===== SUMMARY =====")
        print(f"Hostellers: {len(hostellers)}")
        print(f"Non-hostellers: {len(students)-len(hostellers)}")
        print(f"Pending updates: {len(pending)}")
        print(f"Already configured: {unchanged}")
        print(f"Updated: {len(pending) if apply else 0}")

        print("[PASS] All hostel blocks validated")
        print("[PASS] Room types validated")
        print("[PASS] Unique demo room assignments")
        print("[PASS] Room and floor consistency")
        print("[PASS] No overlapping bus assignments")
        print("[PASS] Non-hostellers protected")
        print("[PASS] Existing conflicting assignments protected")

        if not apply:
            print("[PASS] Dry run complete. No database changes.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()

    main(args.apply)

