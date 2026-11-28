
import json
from pathlib import Path

batch_path = Path("data/raw/batches/batch_05.json")
correction_path = Path("data/raw/batches/batch_05_corrections.json")
output_path = Path("data/processed/bus_routes_merged.json")

batch = json.loads(batch_path.read_text(encoding="utf-8"))
corrections = json.loads(correction_path.read_text(encoding="utf-8"))

directory = next(
    record for record in batch["extracted_records"]
    if "Bus Routes Directory" in record.get("name", "")
)

original_routes = directory["facilities_or_services"]
corrected_routes = corrections["records"]

merged_routes = original_routes + corrected_routes
merged_routes.sort(key=lambda route: route["route_no"])

result = {
    "dataset_name": "VIT Chennai Bus Routes",
    "source": "AmazeCC Bus.pdf (Pages 1-9)",
    "verification_status": "route_numbers_source_checked",
    "total_routes": len(merged_routes),
    "routes": merged_routes
}

assert len(merged_routes) == 110
assert [r["route_no"] for r in merged_routes] == list(range(1, 111))

output_path.write_text(
    json.dumps(result, indent=2, ensure_ascii=False),
    encoding="utf-8"
)

print("Merged route dataset created.")
print("Total routes:", len(merged_routes))
print("Output:", output_path)
print("Original batch modified: No")
