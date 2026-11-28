
import json
from pathlib import Path


# Project data directory
BASE_DIR = Path(__file__).resolve().parent / "data"

FILES = {
    "RAW": BASE_DIR / "raw" / "campus_data_raw.json",
    "PROCESSED": BASE_DIR / "processed" / "campus_data_processed.json",
    "MASTER": BASE_DIR / "master" / "campus_master.json",
}


def validate_file(label, file_path):
    print(f"\nChecking {label}: {file_path.name}")

    if not file_path.exists():
        print("ERROR: File not found.")
        return False

    try:
        with file_path.open("r", encoding="utf-8") as file:
            data = json.load(file)

    except json.JSONDecodeError as error:
        print(f"ERROR: Invalid JSON: {error}")
        return False

    except OSError as error:
        print(f"ERROR: Could not read file: {error}")
        return False

    if not isinstance(data, dict):
        print("ERROR: Top-level JSON must be an object.")
        return False

    records = data.get("records")

    if not isinstance(records, list):
        print("ERROR: 'records' must be a JSON array.")
        return False

    errors = []

    for index, record in enumerate(records):
        if not isinstance(record, dict):
            errors.append(f"Record {index}: must be an object.")
            continue

        if not record.get("name"):
            errors.append(f"Record {index}: missing name.")

        if not record.get("category"):
            errors.append(f"Record {index}: missing category.")

    # Check duplicate name/category combinations
    seen = set()
    duplicates = []

    for index, record in enumerate(records):
        if not isinstance(record, dict):
            continue

        name = str(record.get("name", "")).strip().casefold()
        category = str(record.get("category", "")).strip().casefold()

        if not name or not category:
            continue

        key = (name, category)

        if key in seen:
            duplicates.append(index)
        else:
            seen.add(key)

    if errors:
        for error in errors:
            print(f"ERROR: {error}")

    if duplicates:
        print(f"WARNING: Possible duplicates at record indexes: {duplicates}")

    if errors:
        print("RESULT: FAILED")
        return False

    print(f"Records found: {len(records)}")
    print(f"Possible duplicates: {len(duplicates)}")
    print("RESULT: PASSED")

    return True


def main():
    print("VIT STUDENT SUPER APP - DATA VALIDATOR")
    print("=" * 45)

    results = []

    for label, path in FILES.items():
        results.append(validate_file(label, path))

    print("\n" + "=" * 45)

    if all(results):
        print("ALL FILES PASSED VALIDATION.")
    else:
        print("VALIDATION FAILED. Check the errors above.")


if __name__ == "__main__":
    main()
