from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from typing import List, Optional
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel

from app.db.database import get_session
from app.db.models import Task
from app.auth.middleware import get_current_user_id

router = APIRouter(prefix="/tasks", tags=["Tasks"])


class TaskCreate(BaseModel):
    """Request body for creating a task."""
    category_id: Optional[UUID] = None
    title: str
    description: Optional[str] = None
    due_date: Optional[datetime] = None
    reminder_time: Optional[datetime] = None
    sort_order: Optional[int] = None


class TaskUpdate(BaseModel):
    """Request body for updating a task."""
    category_id: Optional[UUID] = None
    title: Optional[str] = None
    description: Optional[str] = None
    due_date: Optional[datetime] = None
    reminder_time: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    sort_order: Optional[int] = None


class TaskResponse(BaseModel):
    """Response model for a task."""
    id: UUID
    user_id: UUID
    category_id: Optional[UUID]
    title: str
    description: Optional[str]
    due_date: Optional[datetime]
    reminder_time: Optional[datetime]
    completed_at: Optional[datetime]
    sort_order: Optional[int]
    created_at: datetime
    updated_at: datetime
    deleted_at: Optional[datetime]

    class Config:
        from_attributes = True


@router.get("", response_model=List[TaskResponse])
async def list_tasks(
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session),
    include_deleted: bool = False
):
    """List all tasks for the current user."""
    statement = select(Task).where(Task.user_id == user_id)

    if not include_deleted:
        statement = statement.where(Task.deleted_at.is_(None))

    statement = statement.order_by(Task.sort_order, Task.created_at.desc())

    tasks = session.exec(statement).all()
    return tasks


@router.post("", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def create_task(
    task_data: TaskCreate,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Create a new task."""
    task = Task(
        user_id=user_id,
        **task_data.model_dump()
    )

    session.add(task)
    session.commit()
    session.refresh(task)

    return task


@router.get("/{task_id}", response_model=TaskResponse)
async def get_task(
    task_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Get a specific task by ID."""
    task = session.get(Task, task_id)

    if task is None or task.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )

    return task


@router.patch("/{task_id}", response_model=TaskResponse)
async def update_task(
    task_id: UUID,
    task_data: TaskUpdate,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Update a task."""
    task = session.get(Task, task_id)

    if task is None or task.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )

    # Update fields
    update_data = task_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(task, key, value)

    task.updated_at = datetime.utcnow()

    session.add(task)
    session.commit()
    session.refresh(task)

    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Soft delete a task."""
    task = session.get(Task, task_id)

    if task is None or task.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )

    task.deleted_at = datetime.utcnow()
    task.updated_at = datetime.utcnow()

    session.add(task)
    session.commit()

    return None
