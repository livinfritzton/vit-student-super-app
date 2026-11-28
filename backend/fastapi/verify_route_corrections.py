
import json
from pathlib import Path

batch_path = Path("data/raw/batches/batch_05.json")
correction_path = Path("data/raw/batches/batch_05_corrections.json")

batch = json.loads(batch_path.read_text(encoding="utf-8"))
corrections = json.loads(correction_path.read_text(encoding="utf-8"))

directory = next(
    record for record in batch["extracted_records"]
    if "Bus Routes Directory" in record.get("name", "")
)

original_routes = directory["facilities_or_services"]
corrected_routes = corrections["records"]

original_numbers = [route["route_no"] for route in original_routes]
corrected_numbers = [route["route_no"] for route in corrected_routes]

overlap = set(original_numbers) & set(corrected_numbers)
all_numbers = set(original_numbers) | set(corrected_numbers)

print("ORIGINAL ROUTES:", len(original_numbers))
print("CORRECTION ROUTES:", len(corrected_numbers))
print("OVERLAPPING ROUTE NUMBERS:", sorted(overlap))
print("COMBINED UNIQUE ROUTES:", len(all_numbers))
print("MISSING NUMBERS IN 1–110:", sorted(set(range(1, 111)) - all_numbers))

assert len(original_numbers) == 97
assert len(corrected_numbers) == 13
assert not overlap
assert len(all_numbers) == 110
assert all_numbers == set(range(1, 111))

print("\nALL ROUTE CORRECTION CHECKS PASSED.")
