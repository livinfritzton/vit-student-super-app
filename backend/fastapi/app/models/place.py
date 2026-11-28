from typing import Optional
from sqlmodel import SQLModel, Field


class Place(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True)
    category: str = Field(index=True)
    description: Optional[str] = None
    location: Optional[str] = None
    opening_hours: Optional[str] = None
    contact: Optional[str] = None
    is_active: bool = True