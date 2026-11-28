
import json
from pathlib import Path

path = Path("data/processed/bus_routes_merged.json")
data = json.loads(path.read_text(encoding="utf-8"))

routes = data["routes"]

missing_stops = []
missing_names = []
missing_bus_types = []

for route in routes:
    number = route["route_no"]

    if route.get("stops_count") is None:
        missing_stops.append(number)

    if not route.get("route_name"):
        missing_names.append(number)

    if not route.get("bus_type"):
        missing_bus_types.append(number)

print("ROUTE DATA COMPLETENESS AUDIT")
print("=" * 45)

print("Total routes:", len(routes))
print("Routes without stop counts:", missing_stops)
print("Routes without names:", missing_names)
print("Routes without bus types:", missing_bus_types)

print("\nCOMPLETENESS SUMMARY")
print("Stop counts available:", len(routes) - len(missing_stops), "/", len(routes))
print("Names available:", len(routes) - len(missing_names), "/", len(routes))
print("Bus types available:", len(routes) - len(missing_bus_types), "/", len(routes))
