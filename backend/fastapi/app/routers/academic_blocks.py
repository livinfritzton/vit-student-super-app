import json
from pathlib import Path

from fastapi import APIRouter, HTTPException

router = APIRouter(
    prefix="/academic-blocks",
    tags=["Academic Blocks"]
)

DATA_PATH = (
    Path(__file__).resolve().parents[2]
    / "data"
    / "processed"
    / "academic_blocks.json"
)


def load_data():
    if not DATA_PATH.exists():
        raise HTTPException(
            status_code=404,
            detail="Academic blocks dataset not found"
        )

    try:
        return json.loads(
            DATA_PATH.read_text(encoding="utf-8-sig")
        )
    except (OSError, ValueError):
        raise HTTPException(
            status_code=500,
            detail="Unable to read academic blocks dataset"
        )


@router.get("")
def get_academic_blocks():
    return load_data()


@router.get("/search")
def search_academic_blocks(q: str):
    query = q.strip().lower()

    if not query:
        return {"total": 0, "results": []}

    results = []

    for block in load_data()["blocks"]:
        for floor in block["floors"]:
            for room in floor["rooms"]:
                room_number = room.get("room") or ""

                searchable = " ".join([
                    block["id"],
                    floor["floor"],
                    room_number,
                    room["name"],
                    f'{block["id"]}-{room_number}'
                ]).lower()

                if query in searchable:
                    results.append({
                        "block": block["id"],
                        "floor": floor["floor"],
                        "room": room.get("room"),
                        "name": room["name"],
                        "type": "room"
                    })

        for landmark in block.get("landmarks", []):
            searchable = " ".join([
                block["id"],
                landmark["name"],
                landmark.get("location") or ""
            ]).lower()

            if query in searchable:
                results.append({
                    "block": block["id"],
                    "name": landmark["name"],
                    "location": landmark.get("location"),
                    "type": "landmark"
                })

    return {
        "total": len(results),
        "results": results
    }


@router.get("/{block_id}")
def get_academic_block(block_id: str):
    for block in load_data()["blocks"]:
        if block["id"].upper() == block_id.upper():
            return block

    raise HTTPException(
        status_code=404,
        detail="Academic block not found"
    )
