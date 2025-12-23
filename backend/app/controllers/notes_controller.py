from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from typing import List, Optional
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel

from app.db.database import get_session
from app.db.models import Note
from app.auth.middleware import get_current_user_id

router = APIRouter(prefix="/notes", tags=["Notes"])


class NoteCreate(BaseModel):
    """Request body for creating a note."""
    title: str
    content: Optional[str] = None
    pinned: bool = False
    color: Optional[str] = None


class NoteUpdate(BaseModel):
    """Request body for updating a note."""
    title: Optional[str] = None
    content: Optional[str] = None
    pinned: Optional[bool] = None
    color: Optional[str] = None


class NoteResponse(BaseModel):
    """Response model for a note."""
    id: UUID
    user_id: UUID
    title: str
    content: Optional[str]
    pinned: bool
    color: Optional[str]
    created_at: datetime
    updated_at: datetime
    deleted_at: Optional[datetime]

    class Config:
        from_attributes = True


@router.get("", response_model=List[NoteResponse])
async def list_notes(
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session),
    pinned: Optional[bool] = None,
    include_deleted: bool = False
):
    """List all notes for the current user."""
    statement = select(Note).where(Note.user_id == user_id)

    if not include_deleted:
        statement = statement.where(Note.deleted_at.is_(None))

    if pinned is not None:
        statement = statement.where(Note.pinned == pinned)

    # Order: pinned notes first, then by created_at
    statement = statement.order_by(Note.pinned.desc(), Note.created_at.desc())

    notes = session.exec(statement).all()
    return notes


@router.post("", response_model=NoteResponse, status_code=status.HTTP_201_CREATED)
async def create_note(
    note_data: NoteCreate,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Create a new note."""
    note = Note(
        user_id=user_id,
        **note_data.model_dump()
    )

    session.add(note)
    session.commit()
    session.refresh(note)

    return note


@router.get("/{note_id}", response_model=NoteResponse)
async def get_note(
    note_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Get a specific note by ID."""
    note = session.get(Note, note_id)

    if note is None or note.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found"
        )

    return note


@router.patch("/{note_id}", response_model=NoteResponse)
async def update_note(
    note_id: UUID,
    note_data: NoteUpdate,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Update a note."""
    note = session.get(Note, note_id)

    if note is None or note.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found"
        )

    # Update fields
    update_data = note_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(note, key, value)

    note.updated_at = datetime.utcnow()

    session.add(note)
    session.commit()
    session.refresh(note)

    return note


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_note(
    note_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Soft delete a note."""
    note = session.get(Note, note_id)

    if note is None or note.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found"
        )

    note.deleted_at = datetime.utcnow()
    note.updated_at = datetime.utcnow()

    session.add(note)
    session.commit()

    return None
