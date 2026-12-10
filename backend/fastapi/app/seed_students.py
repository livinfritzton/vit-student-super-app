from sqlmodel import Session, select

from app.database import engine, create_db_and_tables
from app.models.student import (
    StudentProfile,
    BusAssignment,
    HostelAssignment,
)
from app.routers.transport import load_routes


BRANCHES = {
    "BCE": ("B.Tech Computer Science and Engineering", "SCOPE"),
    "BEC": ("B.Tech Electronics and Communication Engineering", "SENSE"),
    "BME": ("B.Tech Mechanical Engineering", "SMEC"),
}


STUDENTS = [
    ("26BCE9001", "Aarav Kumar", "college_bus", 100),
    ("26BCE9002", "Arjun Raj", "college_bus", 25),
    ("25BEC9003", "Kavin Anand", "college_bus", 45),
    ("24BME9004", "Aditya Ravi", "college_bus", 60),
    ("23BCE9005", "Vikram Suresh", "college_bus", 80),

    ("26BCE9006", "Rahul Krishna", "hosteller", "A"),
    ("25BEC9007", "Naveen Kumar", "hosteller", "B"),
    ("25BCE9008", "Rohan Prakash", "hosteller", "C"),
    ("24BME9009", "Sanjay Arun", "hosteller", "D"),
    ("26BCE9010", "Ananya Priya", "hosteller", "E"),
    ("25BCE9011", "Karthik Raj", "hosteller", "F"),

    ("26BEC9012", "Varun Anand", "own_transport", None),
    ("23BCE9013", "Akash Ravi", "college_bus", 15),
    ("24BCE9014", "Siddharth Ram", "hosteller", "D"),
    ("26BCE9015", "Harish Kumar", "own_transport", None),
]


def seed_students(db_engine=engine):
    routes = {
        int(route["route_no"]): route
        for route in load_routes()
    }

    created = 0
    skipped = 0

    with Session(db_engine) as session:
        for reg, name, student_type, assignment in STUDENTS:

            existing = session.exec(
                select(StudentProfile).where(
                    StudentProfile.registration_number == reg
                )
            ).first()

            if existing:
                if not existing.is_demo:
                    raise ValueError(f"Non-demo account conflict: {reg}")

                skipped += 1
                continue

            branch = reg[2:5]
            admission_year = 2000 + int(reg[:2])
            year = 2026 - admission_year + 1

            programme, school = BRANCHES[branch]

            student = StudentProfile(
                registration_number=reg,
                name=name,
                programme=programme,
                branch_code=branch,
                school=school,
                admission_year=admission_year,
                year=year,
                semester=year * 2,
                student_type=student_type,
                is_demo=True,
                is_active=True,
            )

            session.add(student)
            session.flush()

            if student_type == "college_bus":
                route_number = int(assignment)

                if route_number not in routes:
                    raise ValueError(
                        f"Invalid bus route: {route_number}"
                    )

                session.add(
                    BusAssignment(
                        student_id=student.id,
                        route_number=route_number,
                    )
                )

            elif student_type == "hosteller":
                session.add(
                    HostelAssignment(
                        student_id=student.id,
                        hostel_block=str(assignment),
                    )
                )

            created += 1

        session.commit()

    print(f"Created: {created}")
    print(f"Skipped: {skipped}")

    return created, skipped


if __name__ == "__main__":
    create_db_and_tables()
    seed_students()