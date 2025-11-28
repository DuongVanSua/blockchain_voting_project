"""Authentication middleware."""
from fastapi import Depends, HTTPException, status  # type: ignore
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials  # type: ignore
from sqlalchemy.orm import Session
from api.database import get_db
from api.services.auth_service import verify_token
from api.services.user_service import get_user
from api.models.user import UserRole
import logging

logger = logging.getLogger(__name__)

# HTTPBearer with auto_error=False to handle errors manually
security = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> dict:
    """Get current authenticated user."""
    if not credentials:
        logger.warning("No authorization credentials provided")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No token provided",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    token = credentials.credentials
    if not token:
        logger.warning("Empty token in credentials")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No token provided",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    logger.debug(f"Verifying token: {token[:20]}...")
    token_data = verify_token(token, token_type="access")
    if token_data is None:
        logger.warning("Token verification failed")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user = get_user(db, token_data.user_id)
    if user is None:
        logger.warning(f"User not found for token user_id: {token_data.user_id}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )
    if not user.is_active:
        logger.warning(f"User {user.id} is inactive")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User is inactive",
        )
    if user.is_blocked:
        logger.warning(f"User {user.id} is blocked")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User is blocked",
        )
    
    logger.debug(f"User authenticated: {user.email} (ID: {user.id}, Role: {user.role})")
    return {
        "id": user.id,
        "email": user.email,
        "role": user.role,
        "name": user.name
    }


def require_admin(current_user: dict = Depends(get_current_user)) -> dict:
    """Require admin role."""
    if current_user["role"] not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    return current_user


def require_auditor(current_user: dict = Depends(get_current_user)) -> dict:
    """Require auditor role."""
    if current_user["role"] not in [UserRole.AUDITOR, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    return current_user

