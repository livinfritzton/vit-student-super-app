
import json
from pathlib import Path
from collections import Counter

path = Path("data/processed/bus_routes_merged.json")
data = json.loads(path.read_text(encoding="utf-8"))

routes = data["routes"]
route_numbers = [route["route_no"] for route in routes]

duplicates = [
    number for number, count in Counter(route_numbers).items()
    if count > 1
]

missing = sorted(set(range(1, 111)) - set(route_numbers))

invalid = []

for route in routes:
    if not isinstance(route.get("route_no"), int):
        invalid.append(route)

    if not route.get("route_name"):
        invalid.append(route)

    if route.get("bus_type") not in ("AC", "Non-AC"):
        invalid.append(route)

print("MERGED ROUTE VALIDATION")
print("=" * 45)
print("Total routes:", len(routes))
print("Duplicate route numbers:", duplicates)
print("Missing route numbers:", missing)
print("Invalid route records:", len(invalid))
print("Declared total:", data.get("total_routes"))

assert len(routes) == 110
assert not duplicates
assert not missing
assert not invalid
assert data["total_routes"] == 110

print("\nMERGED DATASET VALIDATION PASSED.")
