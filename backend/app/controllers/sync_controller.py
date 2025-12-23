from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select, or_
from typing import List as TypeList, Optional, Dict, Any
from uuid import UUID
from datetime import datetime, timezone
from pydantic import BaseModel

from app.db.database import get_session
from app.db.models import (
    Task, TaskCategory, Habit, HabitEntry,
    List as ListModel, ListItem, Note, UserSettings
)
from app.auth.middleware import get_current_user_id

router = APIRouter(prefix="/sync", tags=["Sync"])


def to_naive_datetime(dt: datetime) -> datetime:
    """Convert timezone-aware datetime to naive datetime (UTC)."""
    if dt.tzinfo is not None:
        # Convert to UTC and remove timezone info
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


class MutationRequest(BaseModel):
    """Single mutation to apply."""
    entity: str  # "tasks", "habits", etc.
    operation: str  # "upsert" or "delete"
    id: UUID
    data: Optional[Dict[str, Any]] = None
    updated_at: datetime


class MutationsRequest(BaseModel):
    """Batch of mutations to apply."""
    mutations: TypeList[MutationRequest]


class MutationResult(BaseModel):
    """Result of applying a single mutation."""
    id: UUID
    status: str  # "accepted", "conflict", "rejected"
    server_version: Optional[Dict[str, Any]] = None


class MutationsResponse(BaseModel):
    """Response from applying mutations."""
    results: TypeList[MutationResult]
    next_cursor: str


class ChangesResponse(BaseModel):
    """Response containing delta changes."""
    changes: Dict[str, TypeList[Dict[str, Any]]]
    next_cursor: str


# Map entity names to models
ENTITY_MODELS = {
    "tasks": Task,
    "task_categories": TaskCategory,
    "habits": Habit,
    "habit_entries": HabitEntry,
    "lists": ListModel,
    "list_items": ListItem,
    "notes": Note,
    "user_settings": UserSettings,
}

# Dependency order for applying mutations
# Entities earlier in the list must be processed before entities later in the list
ENTITY_DEPENDENCY_ORDER = [
    "task_categories",  # No dependencies
    "tasks",            # Depends on task_categories
    "habits",           # No dependencies
    "habit_entries",    # Depends on habits
    "lists",            # No dependencies
    "list_items",       # Depends on lists
    "notes",            # No dependencies
    "user_settings",    # No dependencies
]


@router.get("/changes", response_model=ChangesResponse)
async def get_changes(
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session),
    since: Optional[str] = None
):
    """
    Get all changes since the provided cursor.

    Returns all entities that have been created, updated, or deleted
    since the cursor timestamp.
    """
    # Parse cursor (ISO datetime string)
    if since:
        try:
            cursor_time = datetime.fromisoformat(since.replace('Z', '+00:00'))
            # Convert to naive datetime (UTC) for database comparison
            cursor_time = to_naive_datetime(cursor_time)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid cursor format. Use ISO datetime string."
            )
    else:
        # No cursor - return all data
        cursor_time = datetime.min

    changes = {}

    # Query each entity type
    for entity_name, model in ENTITY_MODELS.items():
        if entity_name == "user_settings":
            # User settings is a special case - only one record per user
            statement = select(model).where(
                model.user_id == user_id,
                model.updated_at > cursor_time
            )
        else:
            # Regular entities
            statement = select(model).where(
                model.user_id == user_id,
                model.updated_at > cursor_time
            )

        results = session.exec(statement).all()

        # Convert to dict
        changes[entity_name] = [
            result.model_dump() for result in results
        ]

    # Generate next cursor (current server time)
    next_cursor = datetime.utcnow().isoformat() + 'Z'

    return ChangesResponse(
        changes=changes,
        next_cursor=next_cursor
    )


@router.post("/mutations", response_model=MutationsResponse)
async def apply_mutations(
    mutations_req: MutationsRequest,
    user_id: UUID = Depends(get_current_user_id),
    session: Session = Depends(get_session)
):
    """
    Apply a batch of mutations from the client.

    Implements last-write-wins conflict resolution based on updated_at timestamps.
    """
    results = []

    # Sort mutations by dependency order to avoid foreign key violations
    # (e.g., categories must be created before tasks)
    def get_entity_order(mutation: MutationRequest) -> int:
        try:
            return ENTITY_DEPENDENCY_ORDER.index(mutation.entity)
        except ValueError:
            # Unknown entity - process last
            return len(ENTITY_DEPENDENCY_ORDER)

    sorted_mutations = sorted(mutations_req.mutations, key=get_entity_order)

    for mutation in sorted_mutations:
        # Validate entity type
        if mutation.entity not in ENTITY_MODELS:
            results.append(MutationResult(
                id=mutation.id,
                status="rejected",
                server_version=None
            ))
            continue

        model = ENTITY_MODELS[mutation.entity]

        # Get existing record
        existing = session.get(model, mutation.id)

        if mutation.operation == "upsert":
            # Convert timezone-aware datetime to naive
            mutation_updated_at = to_naive_datetime(mutation.updated_at)

            # Convert any datetime fields in the data
            data = mutation.data.copy()
            for key, value in data.items():
                if isinstance(value, datetime):
                    data[key] = to_naive_datetime(value)

            # Upsert operation
            if existing is None:
                # New record - accept
                try:
                    # Ensure id and user_id are set correctly
                    # (data already contains these from the client)
                    if 'id' not in data:
                        data['id'] = mutation.id
                    if 'user_id' not in data:
                        data['user_id'] = user_id

                    # Create new instance
                    new_record = model(**data)
                    session.add(new_record)
                    session.flush()

                    results.append(MutationResult(
                        id=mutation.id,
                        status="accepted"
                    ))
                except Exception as e:
                    session.rollback()
                    import traceback
                    print(f"[SYNC] Error creating {mutation.entity} {mutation.id}: {str(e)}")
                    print(f"[SYNC] Data was: {data}")
                    print(f"[SYNC] Traceback: {traceback.format_exc()}")
                    results.append(MutationResult(
                        id=mutation.id,
                        status="rejected"
                    ))
            else:
                # Existing record - check timestamp
                existing_updated_at = to_naive_datetime(existing.updated_at)
                if mutation_updated_at > existing_updated_at:
                    # Client version is newer - accept
                    try:
                        for key, value in data.items():
                            if hasattr(existing, key):
                                setattr(existing, key, value)

                        existing.updated_at = mutation_updated_at
                        session.add(existing)
                        session.flush()

                        results.append(MutationResult(
                            id=mutation.id,
                            status="accepted"
                        ))
                    except Exception as e:
                        session.rollback()
                        import traceback
                        print(f"[SYNC] Error updating {mutation.entity} {mutation.id}: {str(e)}")
                        print(f"[SYNC] Data was: {data}")
                        print(f"[SYNC] Traceback: {traceback.format_exc()}")
                        results.append(MutationResult(
                            id=mutation.id,
                            status="rejected"
                        ))
                else:
                    # Server version is newer - conflict
                    results.append(MutationResult(
                        id=mutation.id,
                        status="conflict",
                        server_version=existing.model_dump()
                    ))

        elif mutation.operation == "delete":
            # Convert timezone-aware datetime to naive
            mutation_updated_at = to_naive_datetime(mutation.updated_at)

            # Delete operation (soft delete)
            if existing is None:
                # Already deleted or never existed - accept
                results.append(MutationResult(
                    id=mutation.id,
                    status="accepted"
                ))
            else:
                # Check timestamp
                existing_updated_at = to_naive_datetime(existing.updated_at)
                if mutation_updated_at > existing_updated_at:
                    # Accept deletion
                    existing.deleted_at = mutation_updated_at
                    existing.updated_at = mutation_updated_at
                    session.add(existing)
                    session.flush()

                    results.append(MutationResult(
                        id=mutation.id,
                        status="accepted"
                    ))
                else:
                    # Server version is newer - conflict
                    results.append(MutationResult(
                        id=mutation.id,
                        status="conflict",
                        server_version=existing.model_dump()
                    ))

    # Commit all changes
    try:
        session.commit()
    except Exception as e:
        session.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to apply mutations: {str(e)}"
        )

    # Generate next cursor
    next_cursor = datetime.utcnow().isoformat() + 'Z'

    return MutationsResponse(
        results=results,
        next_cursor=next_cursor
    )
