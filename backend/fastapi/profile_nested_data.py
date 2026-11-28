import json
from pathlib import Path
from collections import defaultdict, Counter

folder = Path("data/raw/batches")
field_types = defaultdict(Counter)


def profile(value, path):
    field_types[path][type(value).__name__] += 1

    if isinstance(value, dict):
        for key, child in value.items():
            profile(child, f"{path}.{key}")

    elif isinstance(value, list):
        for child in value:
            profile(child, f"{path}[]")


all_records = []
timing_updates = []

for i in range(1, 6):
    path = folder / f"batch_{i:02}.json"
    data = json.loads(path.read_text(encoding="utf-8"))

    records = (
        data.get("updated_records")
        or data.get("extracted_records")
        or []
    )

    all_records.extend(records)
    timing_updates.extend(data.get("web_timings_update", []))


for record in all_records:
    profile(record, "record")

for update in timing_updates:
    profile(update, "timing_update")


print("=" * 60)
print("NESTED FIELD TYPE PROFILE")
print("=" * 60)

for path in sorted(field_types):
    counts = ", ".join(
        f"{kind}: {count}"
        for kind, count in field_types[path].items()
    )
    print(f"{path} -> {counts}")


print("\n" + "=" * 60)
print("TRANSPORT ROUTE CHECK")
print("=" * 60)

transport = next(
    r for r in all_records
    if r.get("name") == "VIT Chennai Bus Routes Directory (96 Extracted Routes)"
)

routes = transport.get("facilities_or_services", [])

route_numbers = [
    str(route.get("route_no"))
    for route in routes
    if isinstance(route, dict) and route.get("route_no") is not None
]

print("Route objects:", len(routes))
print("Objects with route numbers:", len(route_numbers))
print("Unique route numbers:", len(set(route_numbers)))
print("Objects without route numbers:", len(routes) - len(route_numbers))

duplicates = [
    number for number, count in Counter(route_numbers).items()
    if count > 1
]

print("Repeated route numbers:", duplicates if duplicates else "None")

print("\nProfiling completed.")