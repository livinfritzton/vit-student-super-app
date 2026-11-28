import json
from pathlib import Path
from datetime import date


BASE_DIR = Path(__file__).resolve().parent
BATCH_DIR = BASE_DIR / "data" / "raw" / "batches"
OUTPUT_FILE = BASE_DIR / "data" / "raw" / "campus_data_raw.json"

BATCH_FILES = [
    f"batch_{number:02d}.json"
    for number in range(1, 6)
]


def load_json(file_path):
    with file_path.open("r", encoding="utf-8") as file:
        return json.load(file)


def main():
    all_records = []
    all_timing_updates = []
    source_batches = []

    for filename in BATCH_FILES:
        file_path = BATCH_DIR / filename

        if not file_path.exists():
            raise FileNotFoundError(
                f"Missing batch file: {file_path}"
            )

        batch_data = load_json(file_path)

        if not isinstance(batch_data, dict):
            raise ValueError(
                f"{filename} must contain a JSON object."
            )

        records = batch_data.get(
            "updated_records",
            batch_data.get("extracted_records", [])
        )

        if not isinstance(records, list):
            raise ValueError(
                f"Records in {filename} must be a list."
            )

        timing_updates = batch_data.get(
            "web_timings_update", []
        )

        if not isinstance(timing_updates, list):
            raise ValueError(
                f"web_timings_update in {filename} must be a list."
            )

        all_records.extend(records)
        all_timing_updates.extend(timing_updates)

        # Preserve each complete original batch payload.
        source_batches.append({
            "filename": filename,
            "original_data": batch_data
        })

        print(
            f"Loaded {filename}: "
            f"{len(records)} records, "
            f"{len(timing_updates)} timing updates"
        )

    output_data = {
        "dataset_name": "VIT Chennai Campus Data",
        "source": "Original Gemini-extracted batch files",
        "extraction_date": date.today().isoformat(),
        "total_records": len(all_records),
        "total_timing_updates": len(all_timing_updates),
        "records": all_records,
        "web_timings_update": all_timing_updates,
        "source_batches": source_batches
    }

    OUTPUT_FILE.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    with OUTPUT_FILE.open("w", encoding="utf-8") as file:
        json.dump(
            output_data,
            file,
            ensure_ascii=False,
            indent=4
        )

    print("\n================================")
    print("CAMPUS RAW DATA COMBINATION DONE")
    print("================================")
    print(f"Main records: {len(all_records)}")
    print(f"Timing updates: {len(all_timing_updates)}")
    print(f"Output: {OUTPUT_FILE}")

    if len(all_records) != 28:
        print(
            "\nWARNING: Expected 28 main records. "
            "Please check the batch inputs."
        )

    if len(all_timing_updates) != 3:
        print(
            "\nWARNING: Expected 3 timing updates. "
            "Please check the batch inputs."
        )


if __name__ == "__main__":
    main()