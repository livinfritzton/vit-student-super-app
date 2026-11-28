import json
from pathlib import Path

folder = Path("data/raw/batches")


def inspect_value(value, indent=0):
    prefix = " " * indent

    if isinstance(value, dict):
        print(prefix + "Object fields:", list(value.keys()))

    elif isinstance(value, list):
        print(prefix + f"List with {len(value)} items")

        if value:
            print(prefix + "First item structure:")
            inspect_value(value[0], indent + 4)

    else:
        print(prefix + "Type:", type(value).__name__)


for i in range(1, 6):
    path = folder / f"batch_{i:02}.json"
    data = json.loads(path.read_text(encoding="utf-8"))

    records = (
        data.get("updated_records")
        or data.get("extracted_records")
        or []
    )

    print("\n" + "=" * 60)
    print(f"BATCH {i:02} - NESTED STRUCTURE")
    print("=" * 60)

    for record in records:
        print(f"\nRECORD: {record.get('name')}")

        for key, value in record.items():
            if isinstance(value, (dict, list)):
                print(f"\n{key}:")
                inspect_value(value, 4)

    if data.get("web_timings_update"):
        print("\nTIMING UPDATE STRUCTURES:")
        for update in data["web_timings_update"]:
            print(update.get("name"))
            inspect_value(update, 4)