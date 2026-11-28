
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select

from app.database import get_session
from app.models import Place
from app.schemas.place import PlaceCreate, PlaceRead, PlaceUpdate


router = APIRouter(
    prefix="/places",
    tags=["Places"]
)


# Get places with search, filters, and pagination
@router.get("/", response_model=List[PlaceRead])
def get_places(
    search: str | None = Query(default=None),
    category: str | None = Query(default=None),
    is_active: bool | None = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    session: Session = Depends(get_session)
):
    statement = select(Place)

    if search and search.strip():
        search_term = f"%{search.strip()}%"
        statement = statement.where(
            Place.name.ilike(search_term)
        )

    if category and category.strip():
        statement = statement.where(
            Place.category.ilike(category.strip())
        )

    if is_active is not None:
        statement = statement.where(
            Place.is_active == is_active
        )

    statement = statement.offset(skip).limit(limit)

    return session.exec(statement).all()


# Get one place by ID
@router.get("/{place_id}", response_model=PlaceRead)
def get_place(
    place_id: int,
    session: Session = Depends(get_session)
):
    place = session.get(Place, place_id)

    if not place:
        raise HTTPException(
            status_code=404,
            detail="Place not found"
        )

    return place


# Create a place
@router.post("/", response_model=PlaceRead, status_code=201)
def create_place(
    place_data: PlaceCreate,
    session: Session = Depends(get_session)
):
    place = Place.model_validate(place_data)

    session.add(place)
    session.commit()
    session.refresh(place)

    return place


# Update a place
@router.patch("/{place_id}", response_model=PlaceRead)
def update_place(
    place_id: int,
    place_data: PlaceUpdate,
    session: Session = Depends(get_session)
):
    place = session.get(Place, place_id)

    if not place:
        raise HTTPException(
            status_code=404,
            detail="Place not found"
        )

    update_data = place_data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(place, key, value)

    session.add(place)
    session.commit()
    session.refresh(place)

    return place


# Delete a place
@router.delete("/{place_id}")
def delete_place(
    place_id: int,
    session: Session = Depends(get_session)
):
    place = session.get(Place, place_id)

    if not place:
        raise HTTPException(
            status_code=404,
            detail="Place not found"
        )

    session.delete(place)
    session.commit()

    return {
        "message": "Place deleted successfully"
    }
