import json
from pathlib import Path
from collections import defaultdict

folder = Path("data/raw/batches")
seen_names = defaultdict(list)

print("=" * 55)
print("VIT STUDENT SUPER APP - DATASET INTEGRITY AUDIT")
print("=" * 55)

total_records = 0
total_timings = 0

for i in range(1, 6):
    path = folder / f"batch_{i:02}.json"
    data = json.loads(path.read_text(encoding="utf-8"))

    records = (
        data.get("updated_records")
        or data.get("extracted_records")
        or []
    )

    timings = data.get("web_timings_update", [])

    print(f"\nBATCH {i:02}")
    print("-" * 40)

    for record in records:
        name = record.get("name", "MISSING NAME")
        category = record.get("category", "MISSING CATEGORY")
        status = record.get("verification_status", "NOT SPECIFIED")

        print(f"Name: {name}")
        print(f"Category: {category}")
        print(f"Verification: {status}")
        print()

        seen_names[name.strip().casefold()].append(
            (i, name)
        )

    total_records += len(records)
    total_timings += len(timings)

print("=" * 55)
print("POSSIBLE DUPLICATE NAMES")
print("=" * 55)

duplicates_found = False

for name, locations in seen_names.items():
    if len(locations) > 1:
        duplicates_found = True
        print(f"\n{name}")
        for batch, original_name in locations:
            print(f"  Batch {batch}: {original_name}")

if not duplicates_found:
    print("No exact-name duplicates detected.")

print("\n" + "=" * 55)
print("AUDIT SUMMARY")
print("=" * 55)
print("Main records:", total_records)
print("Timing updates:", total_timings)
print("Total entries:", total_records + total_timings)