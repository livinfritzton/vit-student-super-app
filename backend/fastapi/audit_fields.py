import json
from pathlib import Path
from collections import defaultdict

folder = Path("data/raw/batches")
field_usage = defaultdict(int)
empty_fields = defaultdict(int)

for i in range(1, 6):
    path = folder / f"batch_{i:02}.json"
    data = json.loads(path.read_text(encoding="utf-8"))

    records = (
        data.get("updated_records")
        or data.get("extracted_records")
        or []
    )

    for record in records:
        for key, value in record.items():
            field_usage[key] += 1

            if value is None or value == "" or value == []:
                empty_fields[key] += 1

print("=" * 55)
print("FIELD COMPLETENESS REPORT")
print("=" * 55)

for field in sorted(field_usage):
    print(f"\nField: {field}")
    print(f"Present in records: {field_usage[field]}")
    print(f"Empty values: {empty_fields[field]}")

print("\nAudit completed.")