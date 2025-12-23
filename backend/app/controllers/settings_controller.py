from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from typing import Optional
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel

from app.db.database import get_session
from app.db.models import UserSettings
from app.auth.middleware import get_current_user_id

router = APIRouter(prefix="/settings", tags=["Settings"])


class SettingsUpdate(BaseModel):
    """Request body for updating settings."""
    theme: Optional[str] = None
    notifications_enabled: Optional[bool] = None
    start_page: Optional[str] = None
    task_ordering: Optional[str] = None
    completed_tasks_placement: Optional[str] = None


class SettingsResponse(BaseModel):
    """Response model for user settings."""
    id: UUID
    user_id: UUID
    theme: str
    notifications_enabled: bool
    start_page: str
    task_ordering: str
    completed_tasks_placement: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


@router.get("", response_model=SettingsResponse)
async def get_settings(
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Get current user's settings."""
    statement = select(UserSettings).where(UserSettings.user_id == user_id)
    settings = session.exec(statement).first()

    if settings is None:
        # Create default settings if they don't exist
        settings = UserSettings(user_id=user_id)
        session.add(settings)
        session.commit()
        session.refresh(settings)

    return settings


@router.patch("", response_model=SettingsResponse)
async def update_settings(
    settings_data: SettingsUpdate,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Update current user's settings."""
    statement = select(UserSettings).where(UserSettings.user_id == user_id)
    settings = session.exec(statement).first()

    if settings is None:
        # Create settings if they don't exist
        settings = UserSettings(
            user_id=user_id,
            **settings_data.model_dump(exclude_unset=True)
        )
        session.add(settings)
    else:
        # Update existing settings
        update_data = settings_data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(settings, key, value)

        settings.updated_at = datetime.utcnow()
        session.add(settings)

    session.commit()
    session.refresh(settings)

    return settings
