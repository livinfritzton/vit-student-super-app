
import json
from pathlib import Path

from fastapi import APIRouter, HTTPException, Query

router = APIRouter(
    prefix="/transport",
    tags=["Transport"]
)

DATA_PATH = (
    Path(__file__).resolve().parents[2]
    / "data"
    / "processed"
    / "bus_routes_merged.json"
)


def load_routes():
    with DATA_PATH.open("r", encoding="utf-8") as file:
        data = json.load(file)

    return data["routes"]


@router.get("/routes")
def get_routes(
    bus_type: str | None = Query(default=None),
    search: str | None = Query(default=None)
):
    routes = load_routes()

    # Filter by bus type
    if bus_type:
        normalized_type = bus_type.strip().lower()

        if normalized_type not in ("ac", "non-ac"):
            raise HTTPException(
                status_code=400,
                detail="bus_type must be AC or Non-AC"
            )

        routes = [
            route for route in routes
            if route["bus_type"].lower() == normalized_type
        ]

    # Search by route name or route number
    if search and search.strip():
        search_term = search.strip().lower()

        routes = [
            route for route in routes
            if (
                search_term in route["route_name"].lower()
                or search_term == str(route["route_no"])
            )
        ]

    return {
        "total": len(routes),
        "routes": routes
    }


@router.get("/routes/{route_no}")
def get_route(route_no: int):
    routes = load_routes()

    route = next(
        (item for item in routes if item["route_no"] == route_no),
        None
    )

    if route is None:
        raise HTTPException(
            status_code=404,
            detail="Route not found"
        )

    return route
