
from typing import Optional, Any

from pydantic import BaseModel, ConfigDict, Field


class CampusRecordCreate(BaseModel):
    record_id: str = Field(min_length=1, max_length=100)
    name: str = Field(min_length=1, max_length=255)
    category: Optional[str] = None
    description: Optional[str] = None
    location: Optional[str] = None
    opening_hours: Any = None
    contact: Any = None
    verification_status: Optional[str] = None
    source: Any = None
    raw_record: dict


class CampusRecordUpdate(BaseModel):
    record_id: Optional[str] = Field(default=None, min_length=1, max_length=100)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    category: Optional[str] = None
    description: Optional[str] = None
    location: Optional[str] = None
    opening_hours: Any = None
    contact: Any = None
    verification_status: Optional[str] = None
    source: Any = None
    raw_record: Optional[dict] = None


class CampusRecordRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    record_id: str
    name: str
    category: Optional[str] = None
    description: Optional[str] = None
    location: Optional[str] = None
    opening_hours: Any = None
    contact: Any = None
    verification_status: Optional[str] = None
    source: Any = None
    raw_record: dict


class CampusTimingUpdateCreate(BaseModel):
    timing_id: str = Field(min_length=1, max_length=100)
    raw_update: dict


class CampusTimingUpdateEdit(BaseModel):
    timing_id: Optional[str] = Field(default=None, min_length=1, max_length=100)
    raw_update: Optional[dict] = None


class CampusTimingUpdateRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    timing_id: str
    raw_update: dict


class CampusRecordListRead(BaseModel):
    total: int
    skip: int
    limit: int
    returned: int
    records: list[CampusRecordRead]
