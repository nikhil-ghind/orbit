from google.auth.transport import requests
from google.oauth2 import id_token
from app.config import settings
from typing import Optional, Dict


class GoogleAuthError(Exception):
    """Raised when Google authentication fails."""
    pass


def verify_google_token(token: str) -> Dict[str, str]:
    """
    Verify Google ID token and return user info.

    Args:
        token: Google ID token from client

    Returns:
        Dict with user info (sub, email, name, picture)

    Raises:
        GoogleAuthError: If token is invalid
    """
    try:
        # Verify the token
        idinfo = id_token.verify_oauth2_token(
            token,
            requests.Request(),
            settings.google_client_id
        )

        # Verify issuer
        if idinfo['iss'] not in ['accounts.google.com', 'https://accounts.google.com']:
            raise GoogleAuthError('Invalid issuer')

        # Extract user info
        return {
            'sub': idinfo['sub'],
            'email': idinfo['email'],
            'name': idinfo.get('name'),
            'picture': idinfo.get('picture'),
        }

    except ValueError as e:
        # Invalid token
        raise GoogleAuthError(f'Invalid token: {str(e)}')
    except Exception as e:
        raise GoogleAuthError(f'Token verification failed: {str(e)}')
