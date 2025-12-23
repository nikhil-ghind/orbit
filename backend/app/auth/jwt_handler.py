from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from uuid import UUID
from app.config import settings


def create_access_token(user_id: UUID) -> str:
    """Create JWT access token for a user."""
    expire = datetime.utcnow() + timedelta(hours=settings.jwt_expiration_hours)

    payload = {
        "sub": str(user_id),
        "exp": expire,
        "iat": datetime.utcnow(),
    }

    token = jwt.encode(
        payload,
        settings.jwt_secret,
        algorithm=settings.jwt_algorithm
    )

    return token


def verify_token(token: str) -> Optional[UUID]:
    """Verify JWT token and return user_id if valid."""
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm]
        )
        user_id_str: str = payload.get("sub")

        if user_id_str is None:
            return None

        return UUID(user_id_str)

    except JWTError:
        return None
