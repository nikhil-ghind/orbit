from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from typing import List, Optional
from uuid import UUID
from datetime import datetime, date, time
from pydantic import BaseModel

from app.db.database import get_session
from app.db.models import Habit, HabitEntry
from app.auth.middleware import get_current_user_id

router = APIRouter(prefix="/habits", tags=["Habits"])


class HabitCreate(BaseModel):
    """Request body for creating a habit."""
    name: str
    description: Optional[str] = None
    reminder_time: Optional[time] = None
    color: Optional[str] = None
    icon: Optional[str] = None


class HabitUpdate(BaseModel):
    """Request body for updating a habit."""
    name: Optional[str] = None
    description: Optional[str] = None
    reminder_time: Optional[time] = None
    color: Optional[str] = None
    icon: Optional[str] = None


class HabitResponse(BaseModel):
    """Response model for a habit."""
    id: UUID
    user_id: UUID
    name: str
    description: Optional[str]
    reminder_time: Optional[time]
    color: Optional[str]
    icon: Optional[str]
    created_at: datetime
    updated_at: datetime
    deleted_at: Optional[datetime]

    class Config:
        from_attributes = True


class HabitEntryCreate(BaseModel):
    """Request body for creating/updating a habit entry."""
    entry_date: date
    completed: bool
    notes: Optional[str] = None


class HabitEntryResponse(BaseModel):
    """Response model for a habit entry."""
    id: UUID
    user_id: UUID
    habit_id: UUID
    entry_date: date
    completed: bool
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime
    deleted_at: Optional[datetime]

    class Config:
        from_attributes = True


@router.get("", response_model=List[HabitResponse])
async def list_habits(
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session),
    include_deleted: bool = False
):
    """List all habits for the current user."""
    statement = select(Habit).where(Habit.user_id == user_id)

    if not include_deleted:
        statement = statement.where(Habit.deleted_at.is_(None))

    statement = statement.order_by(Habit.created_at.desc())

    habits = session.exec(statement).all()
    return habits


@router.post("", response_model=HabitResponse, status_code=status.HTTP_201_CREATED)
async def create_habit(
    habit_data: HabitCreate,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Create a new habit."""
    habit = Habit(
        user_id=user_id,
        **habit_data.model_dump()
    )

    session.add(habit)
    session.commit()
    session.refresh(habit)

    return habit


@router.get("/{habit_id}", response_model=HabitResponse)
async def get_habit(
    habit_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Get a specific habit by ID."""
    habit = session.get(Habit, habit_id)

    if habit is None or habit.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Habit not found"
        )

    return habit


@router.patch("/{habit_id}", response_model=HabitResponse)
async def update_habit(
    habit_id: UUID,
    habit_data: HabitUpdate,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Update a habit."""
    habit = session.get(Habit, habit_id)

    if habit is None or habit.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Habit not found"
        )

    # Update fields
    update_data = habit_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(habit, key, value)

    habit.updated_at = datetime.utcnow()

    session.add(habit)
    session.commit()
    session.refresh(habit)

    return habit


@router.delete("/{habit_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_habit(
    habit_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Soft delete a habit."""
    habit = session.get(Habit, habit_id)

    if habit is None or habit.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Habit not found"
        )

    habit.deleted_at = datetime.utcnow()
    habit.updated_at = datetime.utcnow()

    session.add(habit)
    session.commit()

    return None


@router.get("/{habit_id}/entries", response_model=List[HabitEntryResponse])
async def list_habit_entries(
    habit_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None
):
    """List habit entries for a specific habit."""
    # Verify habit belongs to user
    habit = session.get(Habit, habit_id)
    if habit is None or habit.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Habit not found"
        )

    statement = select(HabitEntry).where(
        HabitEntry.habit_id == habit_id,
        HabitEntry.user_id == user_id,
        HabitEntry.deleted_at.is_(None)
    )

    if start_date:
        statement = statement.where(HabitEntry.entry_date >= start_date)
    if end_date:
        statement = statement.where(HabitEntry.entry_date <= end_date)

    statement = statement.order_by(HabitEntry.entry_date.desc())

    entries = session.exec(statement).all()
    return entries


@router.post("/{habit_id}/entries", response_model=HabitEntryResponse)
async def upsert_habit_entry(
    habit_id: UUID,
    entry_data: HabitEntryCreate,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Create or update a habit entry for a specific date."""
    # Verify habit belongs to user
    habit = session.get(Habit, habit_id)
    if habit is None or habit.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Habit not found"
        )

    # Check if entry already exists
    statement = select(HabitEntry).where(
        HabitEntry.habit_id == habit_id,
        HabitEntry.entry_date == entry_data.entry_date,
        HabitEntry.deleted_at.is_(None)
    )
    existing_entry = session.exec(statement).first()

    if existing_entry:
        # Update existing entry
        existing_entry.completed = entry_data.completed
        existing_entry.notes = entry_data.notes
        existing_entry.updated_at = datetime.utcnow()

        session.add(existing_entry)
        session.commit()
        session.refresh(existing_entry)

        return existing_entry
    else:
        # Create new entry
        entry = HabitEntry(
            user_id=user_id,
            habit_id=habit_id,
            **entry_data.model_dump()
        )

        session.add(entry)
        session.commit()
        session.refresh(entry)

        return entry
