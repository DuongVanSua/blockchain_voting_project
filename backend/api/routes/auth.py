"""Authentication routes."""
from fastapi import APIRouter, Depends, HTTPException, status  # type: ignore
from sqlalchemy.orm import Session
from api.database import get_db
from api.schemas.auth import Token
from api.schemas.user import UserCreate, UserLogin, UserResponse
from api.services.auth_service import (
    authenticate_user,
    create_access_token,
    create_refresh_token,
    verify_token
)
from api.services.user_service import create_user, get_user_by_email
from api.middleware.auth import get_current_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=dict, status_code=status.HTTP_201_CREATED)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """Register a new user."""
    # Check if user already exists
    existing_user = get_user_by_email(db, user_data.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Create user
    user = create_user(db, user_data)
    
    # Create tokens
    access_token = create_access_token(data={"sub": user.id, "email": user.email, "role": user.role.value})
    refresh_token = create_refresh_token(data={"sub": user.id, "email": user.email, "role": user.role.value})
    
    return {
        "success": True,
        "user": UserResponse.model_validate(user).model_dump(),
        "token": Token(
            access_token=access_token,
            refresh_token=refresh_token,
            token_type="bearer"
        ).model_dump()
    }


@router.post("/login", response_model=dict)
def login(credentials: UserLogin, db: Session = Depends(get_db)):
    """Login user."""
    user = authenticate_user(db, credentials.email, credentials.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Create tokens
    access_token = create_access_token(data={"sub": user.id, "email": user.email, "role": user.role.value})
    refresh_token = create_refresh_token(data={"sub": user.id, "email": user.email, "role": user.role.value})
    
    return {
        "success": True,
        "user": UserResponse.model_validate(user).model_dump(),
        "token": Token(
            access_token=access_token,
            refresh_token=refresh_token,
            token_type="bearer"
        ).model_dump()
    }


@router.post("/refresh", response_model=dict)
def refresh_token(refresh_token: str, db: Session = Depends(get_db)):
    """Refresh access token."""
    token_data = verify_token(refresh_token, token_type="refresh")
    if token_data is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
        )
    
    user = get_user_by_email(db, token_data.email)
    if not user or not user.is_active or user.is_blocked:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )
    
    # Create new tokens
    access_token = create_access_token(data={"sub": user.id, "email": user.email, "role": user.role.value})
    new_refresh_token = create_refresh_token(data={"sub": user.id, "email": user.email, "role": user.role.value})
    
    return {
        "success": True,
        "token": Token(
            access_token=access_token,
            refresh_token=new_refresh_token,
            token_type="bearer"
        ).model_dump()
    }


@router.get("/me", response_model=UserResponse)
def get_current_user_info(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Get current user information."""
    from api.services.user_service import get_user
    user = get_user(db, current_user["id"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    return UserResponse.model_validate(user)


@router.post("/logout", response_model=dict)
def logout(current_user: dict = Depends(get_current_user)):
    """Logout user (client should discard tokens)."""
    return {"success": True, "message": "Logged out successfully"}

