
import json
from pathlib import Path

from sqlmodel import Session, select

from app.database import engine
from app.models import CampusRecord, CampusTimingUpdate


BASE_DIR = Path(__file__).resolve().parent

MASTER_FILE = (
    BASE_DIR / "data" / "master" / "campus_master.json"
)


def load_master_data():
    if not MASTER_FILE.exists():
        raise FileNotFoundError(
            f"Master dataset not found: {MASTER_FILE}"
        )

    with MASTER_FILE.open("r", encoding="utf-8") as file:
        return json.load(file)


def import_records(session, records):
    inserted = 0
    updated = 0

    for index, processed_record in enumerate(records, start=1):
        record_id = processed_record.get(
            "record_id", f"CAMPUS-{index:03d}"
        )

        raw_record = processed_record.get("raw_record", {})

        if not isinstance(raw_record, dict):
            raise ValueError(
                f"Invalid raw_record for {record_id}"
            )

        values = {
            "name": processed_record.get("name"),
            "category": processed_record.get("category"),
            "description": processed_record.get("description"),
            "location": processed_record.get("location"),
            "opening_hours": processed_record.get("opening_hours"),
            "contact": processed_record.get("contact"),
            "verification_status": processed_record.get(
                "verification_status"
            ),
            "source": processed_record.get("source"),
            "raw_record": raw_record
        }

        if not values["name"]:
            raise ValueError(
                f"Missing name for {record_id}"
            )

        existing = session.exec(
            select(CampusRecord).where(
                CampusRecord.record_id == record_id
            )
        ).first()

        if existing:
            for key, value in values.items():
                setattr(existing, key, value)

            updated += 1
        else:
            session.add(
                CampusRecord(
                    record_id=record_id,
                    **values
                )
            )
            inserted += 1

    return inserted, updated


def import_timing_updates(session, timing_updates):
    inserted = 0
    updated = 0

    for index, timing_update in enumerate(
        timing_updates, start=1
    ):
        timing_id = f"TIMING-{index:03d}"

        if not isinstance(timing_update, dict):
            raise ValueError(
                f"Invalid timing update: {timing_id}"
            )

        existing = session.exec(
            select(CampusTimingUpdate).where(
                CampusTimingUpdate.timing_id == timing_id
            )
        ).first()

        if existing:
            existing.raw_update = timing_update
            updated += 1
        else:
            session.add(
                CampusTimingUpdate(
                    timing_id=timing_id,
                    raw_update=timing_update
                )
            )
            inserted += 1

    return inserted, updated


def main():
    master_data = load_master_data()

    records = master_data.get("records", [])
    timing_updates = master_data.get(
        "web_timings_update", []
    )

    if not isinstance(records, list):
        raise ValueError("Master records must be a list.")

    if not isinstance(timing_updates, list):
        raise ValueError("Timing updates must be a list.")

    with Session(engine) as session:
        record_inserted, record_updated = import_records(
            session, records
        )

        timing_inserted, timing_updated = import_timing_updates(
            session, timing_updates
        )

        session.commit()

    print("\nCAMPUS DATABASE IMPORT COMPLETE")
    print("--------------------------------")
    print(f"Records inserted: {record_inserted}")
    print(f"Records updated: {record_updated}")
    print(f"Timing updates inserted: {timing_inserted}")
    print(f"Timing updates updated: {timing_updated}")


if __name__ == "__main__":
    main()
