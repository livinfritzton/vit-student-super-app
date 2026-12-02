import json
from pathlib import Path

from sqlmodel import Session, select
from app.database import engine
from app.models import CampusRecord, CampusTimingUpdate
from import_campus_data import import_records, import_timing_updates

BASE_DIR = Path(__file__).resolve().parent.parent

PUBLIC_DATASET = (
    BASE_DIR / "data" / "processed" / "campus_public.json"
)


def seed_campus_data():
    if not PUBLIC_DATASET.exists():
        print("WARNING: Campus public dataset not found.")
        return

    with Session(engine) as session:
        existing = session.exec(
            select(CampusRecord).limit(1)
        ).first()

        if existing is not None:
            print("Campus database already populated.")
            return

        data = json.loads(
            PUBLIC_DATASET.read_text(encoding="utf-8")
        )

        records = data.get("records", [])
        updates = data.get("web_timings_update", [])

        inserted, updated = import_records(
            session, records
        )

        timing_inserted, timing_updated = import_timing_updates(
            session, updates
        )

        session.commit()

        print("CAMPUS DATABASE SEEDED SUCCESSFULLY")
        print(f"Records inserted: {inserted}")
        print(f"Timing updates inserted: {timing_inserted}")
