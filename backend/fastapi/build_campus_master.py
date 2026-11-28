import json
from pathlib import Path
from datetime import datetime, timezone


BASE_DIR = Path(__file__).resolve().parent

INPUT_FILE = (
    BASE_DIR / "data" / "processed"
    / "campus_data_processed.json"
)

OUTPUT_FILE = (
    BASE_DIR / "data" / "master"
    / "campus_master.json"
)


def load_json(path):
    with path.open("r", encoding="utf-8") as file:
        return json.load(file)


def save_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)

    with path.open("w", encoding="utf-8") as file:
        json.dump(data, file, ensure_ascii=False, indent=4)


def main():
    if not INPUT_FILE.exists():
        raise FileNotFoundError(
            f"Processed dataset not found: {INPUT_FILE}"
        )

    processed = load_json(INPUT_FILE)

    records = processed.get("records", [])
    timing_updates = processed.get("web_timings_update", [])

    master_data = {
        "dataset_name": "VIT Chennai Campus Master Dataset",
        "version": "1.0",
        "status": "consolidated_pending_validation",
        "last_updated": datetime.now(timezone.utc).isoformat(),
        "total_records": len(records),
        "total_timing_updates": len(timing_updates),
        "records": records,
        "web_timings_update": timing_updates,
        "source": {
            "processed_file": "data/processed/campus_data_processed.json",
            "description": (
                "Consolidated from the five original campus data batches. "
                "Original nested records are retained."
            )
        }
    }

    save_json(OUTPUT_FILE, master_data)

    print("CAMPUS MASTER DATASET CREATED")
    print("--------------------------------")
    print(f"Master records: {len(records)}")
    print(f"Timing updates: {len(timing_updates)}")
    print(f"Status: {master_data['status']}")
    print(f"Output: {OUTPUT_FILE}")


if __name__ == "__main__":
    main()