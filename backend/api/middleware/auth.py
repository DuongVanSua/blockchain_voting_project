from typing import Optional
from fastapi import Depends, HTTPException, status  # type: ignore
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials  # type: ignore
from sqlalchemy.orm import Session
from api.database import get_db
from api.services.auth_service import verify_token
from api.services.user_service import get_user
from api.models.user import UserRole
from api.config import settings
import logging

logger = logging.getLogger(__name__)

security = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db)
) -> dict:
    if not credentials:
        logger.warning("No authorization credentials provided")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No authentication credentials provided",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    token = credentials.credentials
    if not token:
        logger.warning("No token string found in credentials")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No token string provided",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    logger.info(f"Verifying token: {token[:30]}... (length: {len(token)})")
    logger.debug(f"JWT_SECRET_KEY: {settings.JWT_SECRET_KEY[:20]}... (length: {len(settings.JWT_SECRET_KEY)})")
    token_data = verify_token(token, token_type="access")
    if token_data is None:
        logger.warning(f"Token verification failed for token: {token[:30]}...")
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
    if current_user["role"] not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    return current_user


def require_auditor(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user["role"] not in [UserRole.AUDITOR, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    return current_user


def require_super_admin(current_user: dict = Depends(get_current_user)) -> dict:
    """Require SUPER_ADMIN role"""
    if current_user["role"] != UserRole.SUPER_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Super admin access required"
        )
    return current_user