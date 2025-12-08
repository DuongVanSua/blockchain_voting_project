from fastapi import APIRouter, Depends, HTTPException, status, Request  # type: ignore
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
from api.services.activity_service import create_activity_log
from api.middleware.auth import get_current_user
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=dict, status_code=status.HTTP_201_CREATED)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    
    try:
        logger.info(f"Register attempt for email: {user_data.email}")
        
        existing_user = get_user_by_email(db, user_data.email)
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        
        user = create_user(db, user_data)
        logger.info(f"User created successfully: {user.id}")
        
        # Log activity
        try:
            create_activity_log(
                db=db,
                action="USER_REGISTERED",
                user_id=user.id,
                details={"email": user.email, "role": user.role.value}
            )
        except Exception as e:
            logger.warning(f"Failed to log activity: {e}")
        
        access_token = create_access_token(data={"sub": str(user.id), "email": user.email, "role": user.role.value})
        refresh_token = create_refresh_token(data={"sub": str(user.id), "email": user.email, "role": user.role.value})
        
        return {
            "success": True,
            "user": UserResponse.model_validate(user).model_dump(),
            "token": Token(
                access_token=access_token,
                refresh_token=refresh_token,
                token_type="bearer"
            ).model_dump()
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Register error: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Registration failed: {str(e)}"
        )


@router.post("/login", response_model=dict)
def login(credentials: UserLogin, request: Request, db: Session = Depends(get_db)):
    user = authenticate_user(db, credentials.email, credentials.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Log activity
    try:
        ip_address = request.client.host if request else None
        user_agent = request.headers.get("user-agent") if request else None
        create_activity_log(
            db=db,
            action="USER_LOGIN",
            user_id=user.id,
            details={"email": user.email},
            ip_address=ip_address,
            user_agent=user_agent
        )
    except Exception as e:
        logger.warning(f"Failed to log activity: {e}")
    
    access_token = create_access_token(data={"sub": str(user.id), "email": user.email, "role": user.role.value})
    refresh_token = create_refresh_token(data={"sub": str(user.id), "email": user.email, "role": user.role.value})
    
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
    
    access_token = create_access_token(data={"sub": str(user.id), "email": user.email, "role": user.role.value})
    new_refresh_token = create_refresh_token(data={"sub": str(user.id), "email": user.email, "role": user.role.value})
    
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
    return {"success": True, "message": "Logged out successfully"}