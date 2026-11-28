
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.database import get_session
from app.models import CampusRecord, CampusTimingUpdate

from app.schemas.campus import (
    CampusRecordCreate,
    CampusRecordUpdate,
    CampusRecordRead,
    CampusRecordListRead,
    CampusTimingUpdateCreate,
    CampusTimingUpdateEdit,
    CampusTimingUpdateRead
)


router = APIRouter(prefix="/campus", tags=["Campus"])


# --------------------------------------------------
# SEARCH HELPER
# --------------------------------------------------

def apply_campus_search(statement, search: Optional[str] = None):
    if search:
        search_filter = f"%{search}%"

        statement = statement.where(
            or_(
                CampusRecord.name.ilike(search_filter),
                CampusRecord.description.ilike(search_filter),
                CampusRecord.location.ilike(search_filter)
            )
        )

    return statement


# --------------------------------------------------
# CAMPUS RECORDS - READ
# --------------------------------------------------

@router.get("/records", response_model=CampusRecordListRead)
def get_campus_records(
    search: Optional[str] = None,
    category: Optional[str] = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=500),
    session: Session = Depends(get_session)
):
    statement = select(CampusRecord)
    count_statement = select(func.count()).select_from(CampusRecord)

    statement = apply_campus_search(statement, search)
    count_statement = apply_campus_search(count_statement, search)

    if category:
        category_filter = CampusRecord.category.ilike(f"%{category}%")

        statement = statement.where(category_filter)
        count_statement = count_statement.where(category_filter)

    total = session.exec(count_statement).one()

    records = session.exec(
        statement.offset(skip).limit(limit)
    ).all()

    return {
        "total": total,
        "skip": skip,
        "limit": limit,
        "returned": len(records),
        "records": records
    }


@router.get("/records/{record_id}", response_model=CampusRecordRead)
def get_campus_record(
    record_id: str,
    session: Session = Depends(get_session)
):
    record = session.exec(
        select(CampusRecord).where(
            CampusRecord.record_id == record_id
        )
    ).first()

    if not record:
        raise HTTPException(
            status_code=404,
            detail="Campus record not found"
        )

    return record


# --------------------------------------------------
# CAMPUS RECORDS - CREATE
# --------------------------------------------------

@router.post("/records", response_model=CampusRecordRead, status_code=201)
def create_campus_record(
    record_data: CampusRecordCreate,
    session: Session = Depends(get_session)
):
    existing = session.exec(
        select(CampusRecord).where(
            CampusRecord.record_id == record_data.record_id
        )
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Campus record ID already exists"
        )

    record = CampusRecord(**record_data.model_dump())

    try:
        session.add(record)
        session.commit()
        session.refresh(record)

    except IntegrityError:
        session.rollback()
        raise HTTPException(
            status_code=409,
            detail="Campus record could not be created because of a duplicate ID"
        )

    return record


# --------------------------------------------------
# CAMPUS RECORDS - UPDATE
# --------------------------------------------------

@router.patch("/records/{record_id}", response_model=CampusRecordRead)
def update_campus_record(
    record_id: str,
    record_data: CampusRecordUpdate,
    session: Session = Depends(get_session)
):
    record = session.exec(
        select(CampusRecord).where(
            CampusRecord.record_id == record_id
        )
    ).first()

    if not record:
        raise HTTPException(
            status_code=404,
            detail="Campus record not found"
        )

    update_data = record_data.model_dump(exclude_unset=True)

    new_record_id = update_data.get("record_id")

    if new_record_id and new_record_id != record.record_id:
        existing = session.exec(
            select(CampusRecord).where(
                CampusRecord.record_id == new_record_id
            )
        ).first()

        if existing:
            raise HTTPException(
                status_code=409,
                detail="The new campus record ID already exists"
            )

    for key, value in update_data.items():
        setattr(record, key, value)

    try:
        session.add(record)
        session.commit()
        session.refresh(record)

    except IntegrityError:
        session.rollback()
        raise HTTPException(
            status_code=409,
            detail="Campus record update caused a duplicate ID"
        )

    return record


# --------------------------------------------------
# CAMPUS RECORDS - DELETE
# --------------------------------------------------

@router.delete("/records/{record_id}")
def delete_campus_record(
    record_id: str,
    session: Session = Depends(get_session)
):
    record = session.exec(
        select(CampusRecord).where(
            CampusRecord.record_id == record_id
        )
    ).first()

    if not record:
        raise HTTPException(
            status_code=404,
            detail="Campus record not found"
        )

    session.delete(record)
    session.commit()

    return {
        "message": "Campus record deleted successfully",
        "record_id": record_id
    }


# --------------------------------------------------
# TIMING UPDATES - READ
# --------------------------------------------------

@router.get(
    "/timing-updates",
    response_model=list[CampusTimingUpdateRead]
)
def get_timing_updates(
    session: Session = Depends(get_session)
):
    return session.exec(
        select(CampusTimingUpdate)
    ).all()


@router.get(
    "/timing-updates/{timing_id}",
    response_model=CampusTimingUpdateRead
)
def get_timing_update(
    timing_id: str,
    session: Session = Depends(get_session)
):
    update = session.exec(
        select(CampusTimingUpdate).where(
            CampusTimingUpdate.timing_id == timing_id
        )
    ).first()

    if not update:
        raise HTTPException(
            status_code=404,
            detail="Timing update not found"
        )

    return update


# --------------------------------------------------
# TIMING UPDATES - CREATE
# --------------------------------------------------

@router.post(
    "/timing-updates",
    response_model=CampusTimingUpdateRead,
    status_code=201
)
def create_timing_update(
    update_data: CampusTimingUpdateCreate,
    session: Session = Depends(get_session)
):
    existing = session.exec(
        select(CampusTimingUpdate).where(
            CampusTimingUpdate.timing_id == update_data.timing_id
        )
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Timing update ID already exists"
        )

    update = CampusTimingUpdate(**update_data.model_dump())

    try:
        session.add(update)
        session.commit()
        session.refresh(update)

    except IntegrityError:
        session.rollback()
        raise HTTPException(
            status_code=409,
            detail="Timing update could not be created because of a duplicate ID"
        )

    return update


# --------------------------------------------------
# TIMING UPDATES - UPDATE
# --------------------------------------------------

@router.patch(
    "/timing-updates/{timing_id}",
    response_model=CampusTimingUpdateRead
)
def edit_timing_update(
    timing_id: str,
    update_data: CampusTimingUpdateEdit,
    session: Session = Depends(get_session)
):
    update = session.exec(
        select(CampusTimingUpdate).where(
            CampusTimingUpdate.timing_id == timing_id
        )
    ).first()

    if not update:
        raise HTTPException(
            status_code=404,
            detail="Timing update not found"
        )

    changes = update_data.model_dump(exclude_unset=True)

    new_timing_id = changes.get("timing_id")

    if new_timing_id and new_timing_id != update.timing_id:
        existing = session.exec(
            select(CampusTimingUpdate).where(
                CampusTimingUpdate.timing_id == new_timing_id
            )
        ).first()

        if existing:
            raise HTTPException(
                status_code=409,
                detail="The new timing update ID already exists"
            )

    for key, value in changes.items():
        setattr(update, key, value)

    try:
        session.add(update)
        session.commit()
        session.refresh(update)

    except IntegrityError:
        session.rollback()
        raise HTTPException(
            status_code=409,
            detail="Timing update caused a duplicate ID"
        )

    return update


# --------------------------------------------------
# TIMING UPDATES - DELETE
# --------------------------------------------------

@router.delete("/timing-updates/{timing_id}")
def delete_timing_update(
    timing_id: str,
    session: Session = Depends(get_session)
):
    update = session.exec(
        select(CampusTimingUpdate).where(
            CampusTimingUpdate.timing_id == timing_id
        )
    ).first()

    if not update:
        raise HTTPException(
            status_code=404,
            detail="Timing update not found"
        )

    session.delete(update)
    session.commit()

    return {
        "message": "Timing update deleted successfully",
        "timing_id": timing_id
    }


# --------------------------------------------------
# CAMPUS CATEGORIES
# --------------------------------------------------

@router.get("/categories")
def get_campus_categories(
    session: Session = Depends(get_session)
):
    statement = (
        select(CampusRecord.category)
        .where(CampusRecord.category.is_not(None))
        .distinct()
        .order_by(CampusRecord.category)
    )

    categories = session.exec(statement).all()

    return {
        "total": len(categories),
        "categories": categories
    }


# --------------------------------------------------
# CAMPUS STATISTICS
# --------------------------------------------------

@router.get("/stats")
def get_campus_stats(
    session: Session = Depends(get_session)
):
    total_records = session.exec(
        select(func.count()).select_from(CampusRecord)
    ).one()

    total_categories = session.exec(
        select(func.count(func.distinct(CampusRecord.category)))
        .where(CampusRecord.category.is_not(None))
    ).one()

    total_timing_updates = session.exec(
        select(func.count()).select_from(CampusTimingUpdate)
    ).one()

    return {
        "total_records": total_records,
        "total_categories": total_categories,
        "total_timing_updates": total_timing_updates
    }
