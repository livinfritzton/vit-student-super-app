import json
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent

INPUT_FILE = BASE_DIR / "data" / "raw" / "campus_data_raw.json"
OUTPUT_FILE = BASE_DIR / "data" / "processed" / "campus_data_processed.json"


def load_json(path):
    with path.open("r", encoding="utf-8") as file:
        return json.load(file)


def save_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)

    with path.open("w", encoding="utf-8") as file:
        json.dump(data, file, ensure_ascii=False, indent=4)


def normalize_record(record, index):
    if not isinstance(record, dict):
        raise ValueError(
            f"Record {index} is not a JSON object."
        )

    return {
        "record_id": f"CAMPUS-{index:03d}",
        "name": record.get("name"),
        "category": record.get("category"),
        "description": record.get("description"),
        "location": record.get("location"),
        "opening_hours": record.get("opening_hours"),
        "contact": record.get("contact"),
        "verification_status": record.get("verification_status"),
        "source": record.get("source"),
        "raw_record": record
    }


def main():
    if not INPUT_FILE.exists():
        raise FileNotFoundError(
            f"Raw dataset not found: {INPUT_FILE}"
        )

    raw_data = load_json(INPUT_FILE)
    records = raw_data.get("records", [])

    processed_records = [
        normalize_record(record, index)
        for index, record in enumerate(records, start=1)
    ]

    output_data = {
        "dataset_name": "VIT Chennai Campus Data",
        "processing_status": "processed",
        "total_records": len(processed_records),
        "records": processed_records,

        # Kept separate from the main campus records.
        "web_timings_update": raw_data.get(
            "web_timings_update", []
        ),

        "source": "campus_data_raw.json"
    }

    save_json(OUTPUT_FILE, output_data)

    print("CAMPUS DATA PROCESSING COMPLETE")
    print("--------------------------------")
    print(f"Input records: {len(records)}")
    print(f"Processed records: {len(processed_records)}")
    print(
        "Timing updates:",
        len(output_data["web_timings_update"])
    )
    print(f"Output: {OUTPUT_FILE}")


if __name__ == "__main__":
    main()