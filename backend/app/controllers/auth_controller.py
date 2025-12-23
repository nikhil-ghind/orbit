from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from pydantic import BaseModel
from app.db.database import get_session
from app.db.models import User, UserSettings
from app.auth.google_auth import verify_google_token, GoogleAuthError
from app.auth.jwt_handler import create_access_token

router = APIRouter(prefix="/auth", tags=["Authentication"])


class GoogleLoginRequest(BaseModel):
    """Request body for Google login."""
    id_token: str


class LoginResponse(BaseModel):
    """Response for successful login."""
    access_token: str
    token_type: str = "bearer"
    user: dict


@router.post("/google", response_model=LoginResponse)
async def google_login(
    request: GoogleLoginRequest,
    session: Session = Depends(get_session)
):
    """
    Authenticate user with Google ID token.

    1. Verify Google ID token
    2. Create or update user in database
    3. Issue app JWT token
    """
    try:
        # Verify Google token
        user_info = verify_google_token(request.id_token)

    except GoogleAuthError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e)
        )

    # Find or create user
    statement = select(User).where(User.google_sub == user_info['sub'])
    user = session.exec(statement).first()

    if user is None:
        # Create new user
        user = User(
            google_sub=user_info['sub'],
            email=user_info['email'],
            name=user_info.get('name'),
            picture_url=user_info.get('picture')
        )
        session.add(user)
        session.commit()
        session.refresh(user)

        # Create default settings for new user
        settings = UserSettings(user_id=user.id)
        session.add(settings)
        session.commit()

    else:
        # Update existing user info
        user.email = user_info['email']
        user.name = user_info.get('name')
        user.picture_url = user_info.get('picture')
        session.add(user)
        session.commit()
        session.refresh(user)

    # Create JWT token
    access_token = create_access_token(user.id)

    return LoginResponse(
        access_token=access_token,
        user={
            "id": str(user.id),
            "email": user.email,
            "name": user.name,
            "picture_url": user.picture_url
        }
    )
