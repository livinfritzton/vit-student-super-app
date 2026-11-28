
missing_routes = {
    10: ("MADHYAKAILASH", "AC", 2),
    25: ("MADIPAKKAM", "AC", 2),
    26: ("KOTTIVAKKAM", "AC", 4),
    41: ("NATHAMUNI", "AC", 3),
    42: ("CHENGALPATTU", "AC", 4),
    57: ("AYAPAKKAM JUNCTION", "AC", 2),
    58: ("AMBATTUR ORAGADAM", "AC", 2),
    73: ("PALLAVARAM", "AC", 1),
    74: ("TAMBARAM RAILWAY STATION", "Non-AC", 4),
    89: ("KAIVELI", "Non-AC", 4),
    90: ("BOLLINENI HILLS", "Non-AC", 1),
    105: ("THATHANKUPPAM", "AC", 3),
    106: ("PORUR BAIKADAI", "AC", 1),
}

print("MISSING ROUTE CORRECTION REPORT")
print("=" * 50)

for route_no, (name, bus_type, stops) in missing_routes.items():
    print(
        f"Route {route_no} | {name} | "
        f"{bus_type} | {stops} stops"
    )

print("=" * 50)
print("Confirmed missing routes:", len(missing_routes))
print("Expected total routes:", 97 + len(missing_routes))
