import json
from pathlib import Path

batch_folder = Path("data/raw/batches")

print("BATCH VALIDATION")
print("=" * 45)

for i in range(1, 6):
    file_path = batch_folder / f"batch_{i:02}.json"

    print(f"\nChecking: {file_path.name}")

    if not file_path.exists():
        print("MISSING FILE")
        continue

    try:
        data = json.loads(file_path.read_text(encoding="utf-8"))

        print("JSON: VALID")
        print("Top-level sections:", list(data.keys()))

        for key, value in data.items():
            if isinstance(value, list):
                print(f"  {key}: {len(value)} entries")

    except json.JSONDecodeError as error:
        print("INVALID JSON:", error)

print("\nValidation check completed.")