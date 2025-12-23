from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from typing import List as TypeList, Optional
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel

from app.db.database import get_session
from app.db.models import List, ListItem
from app.auth.middleware import get_current_user_id

router = APIRouter(prefix="/lists", tags=["Lists"])


class ListCreate(BaseModel):
    """Request body for creating a list."""
    name: str
    description: Optional[str] = None
    color: Optional[str] = None
    icon: Optional[str] = None


class ListUpdate(BaseModel):
    """Request body for updating a list."""
    name: Optional[str] = None
    description: Optional[str] = None
    color: Optional[str] = None
    icon: Optional[str] = None


class ListResponse(BaseModel):
    """Response model for a list."""
    id: UUID
    user_id: UUID
    name: str
    description: Optional[str]
    color: Optional[str]
    icon: Optional[str]
    created_at: datetime
    updated_at: datetime
    deleted_at: Optional[datetime]

    class Config:
        from_attributes = True


class ListItemCreate(BaseModel):
    """Request body for creating a list item."""
    content: str
    checked: bool = False
    sort_order: Optional[int] = None


class ListItemUpdate(BaseModel):
    """Request body for updating a list item."""
    content: Optional[str] = None
    checked: Optional[bool] = None
    sort_order: Optional[int] = None


class ListItemResponse(BaseModel):
    """Response model for a list item."""
    id: UUID
    user_id: UUID
    list_id: UUID
    content: str
    checked: bool
    sort_order: Optional[int]
    created_at: datetime
    updated_at: datetime
    deleted_at: Optional[datetime]

    class Config:
        from_attributes = True


# List endpoints

@router.get("", response_model=TypeList[ListResponse])
async def list_lists(
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session),
    include_deleted: bool = False
):
    """List all lists for the current user."""
    statement = select(List).where(List.user_id == user_id)

    if not include_deleted:
        statement = statement.where(List.deleted_at.is_(None))

    statement = statement.order_by(List.created_at.desc())

    lists = session.exec(statement).all()
    return lists


@router.post("", response_model=ListResponse, status_code=status.HTTP_201_CREATED)
async def create_list(
    list_data: ListCreate,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Create a new list."""
    new_list = List(
        user_id=user_id,
        **list_data.model_dump()
    )

    session.add(new_list)
    session.commit()
    session.refresh(new_list)

    return new_list


@router.get("/{list_id}", response_model=ListResponse)
async def get_list(
    list_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Get a specific list by ID."""
    list_obj = session.get(List, list_id)

    if list_obj is None or list_obj.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="List not found"
        )

    return list_obj


@router.patch("/{list_id}", response_model=ListResponse)
async def update_list(
    list_id: UUID,
    list_data: ListUpdate,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Update a list."""
    list_obj = session.get(List, list_id)

    if list_obj is None or list_obj.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="List not found"
        )

    # Update fields
    update_data = list_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(list_obj, key, value)

    list_obj.updated_at = datetime.utcnow()

    session.add(list_obj)
    session.commit()
    session.refresh(list_obj)

    return list_obj


@router.delete("/{list_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_list(
    list_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Soft delete a list."""
    list_obj = session.get(List, list_id)

    if list_obj is None or list_obj.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="List not found"
        )

    list_obj.deleted_at = datetime.utcnow()
    list_obj.updated_at = datetime.utcnow()

    session.add(list_obj)
    session.commit()

    return None


# List item endpoints

@router.get("/{list_id}/items", response_model=TypeList[ListItemResponse])
async def list_items(
    list_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session),
    include_deleted: bool = False
):
    """List all items in a specific list."""
    # Verify list belongs to user
    list_obj = session.get(List, list_id)
    if list_obj is None or list_obj.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="List not found"
        )

    statement = select(ListItem).where(
        ListItem.list_id == list_id,
        ListItem.user_id == user_id
    )

    if not include_deleted:
        statement = statement.where(ListItem.deleted_at.is_(None))

    statement = statement.order_by(ListItem.sort_order, ListItem.created_at.desc())

    items = session.exec(statement).all()
    return items


@router.post("/{list_id}/items", response_model=ListItemResponse, status_code=status.HTTP_201_CREATED)
async def create_list_item(
    list_id: UUID,
    item_data: ListItemCreate,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Create a new item in a list."""
    # Verify list belongs to user
    list_obj = session.get(List, list_id)
    if list_obj is None or list_obj.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="List not found"
        )

    item = ListItem(
        user_id=user_id,
        list_id=list_id,
        **item_data.model_dump()
    )

    session.add(item)
    session.commit()
    session.refresh(item)

    return item


@router.patch("/{list_id}/items/{item_id}", response_model=ListItemResponse)
async def update_list_item(
    list_id: UUID,
    item_id: UUID,
    item_data: ListItemUpdate,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Update a list item."""
    item = session.get(ListItem, item_id)

    if item is None or item.user_id != user_id or item.list_id != list_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="List item not found"
        )

    # Update fields
    update_data = item_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(item, key, value)

    item.updated_at = datetime.utcnow()

    session.add(item)
    session.commit()
    session.refresh(item)

    return item


@router.delete("/{list_id}/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_list_item(
    list_id: UUID,
    item_id: UUID,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """Soft delete a list item."""
    item = session.get(ListItem, item_id)

    if item is None or item.user_id != user_id or item.list_id != list_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="List item not found"
        )

    item.deleted_at = datetime.utcnow()
    item.updated_at = datetime.utcnow()

    session.add(item)
    session.commit()

    return None
