
from typing import Optional
from sqlmodel import SQLModel


class PlaceCreate(SQLModel):
    name: str
    category: str
    description: Optional[str] = None
    location: Optional[str] = None
    opening_hours: Optional[str] = None
    contact: Optional[str] = None


class PlaceRead(SQLModel):
    id: int
    name: str
    category: str
    description: Optional[str] = None
    location: Optional[str] = None
    opening_hours: Optional[str] = None
    contact: Optional[str] = None
    is_active: bool


class PlaceUpdate(SQLModel):
    name: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    location: Optional[str] = None
    opening_hours: Optional[str] = None
    contact: Optional[str] = None
    is_active: Optional[bool] = None
