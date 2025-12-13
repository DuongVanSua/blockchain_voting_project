from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import Optional
from api.database import get_db
from api.schemas.user import UserCreate, UserUpdate, UserResponse
from api.models.user import UserRole, KYCStatus
from api.services.user_service import (
    get_users,
    get_user,
    create_user,
    update_user,
    block_user,
    unblock_user,
    delete_user
)
from api.middleware.auth import get_current_user, require_admin
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.get("", response_model=dict)
def list_users(
    page: int = Query(1, ge=1),
    limit: int = Query(100, ge=1, le=100),
    role: Optional[UserRole] = Query(None),
    kyc_status: Optional[KYCStatus] = Query(None),
    search: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None),
    is_blocked: Optional[bool] = Query(None),
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    try:
        if role is not None and (isinstance(role, str) and role.lower() in ['null', 'undefined', '']):
            role = None
        if kyc_status is not None and (isinstance(kyc_status, str) and kyc_status.lower() in ['null', 'undefined', '']):
            kyc_status = None
        if search is not None and (search == '' or search.lower() in ['null', 'undefined']):
            search = None
        if is_active is not None and (isinstance(is_active, str) and is_active.lower() in ['null', 'undefined', '']):
            is_active = None
        if is_blocked is not None and (isinstance(is_blocked, str) and is_blocked.lower() in ['null', 'undefined', '']):
            is_blocked = None
        skip = (page - 1) * limit
        users = get_users(
            db=db,
            skip=skip,
            limit=limit,
            role=role,
            kyc_status=kyc_status,
            search=search,
            is_active=is_active,
            is_blocked=is_blocked
        )

        from api.models.user import User
        count_query = db.query(User)
        if role:
            count_query = count_query.filter(User.role == role)
        if kyc_status:
            count_query = count_query.filter(User.kyc_status == kyc_status)
        if search:
            from sqlalchemy import or_
            search_filter = or_(
                User.name.ilike(f"%{search}%"),
                User.email.ilike(f"%{search}%")
            )
            count_query = count_query.filter(search_filter)
        if is_active is not None:
            count_query = count_query.filter(User.is_active == is_active)
        if is_blocked is not None:
            count_query = count_query.filter(User.is_blocked == is_blocked)
        total = count_query.count()

        return {
            "success": True,
            "users": [UserResponse.model_validate(user).model_dump() for user in users],
            "total": total,
            "page": page,
            "limit": limit
        }
    except Exception as e:
        logger.error(f"List users error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch users: {str(e)}"
        )


@router.get("/{user_id}", response_model=UserResponse)
def get_user_details(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        if current_user["id"] != user_id and current_user["role"] not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not enough permissions"
            )

        user = get_user(db, user_id)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        return UserResponse.model_validate(user)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get user details error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch user: {str(e)}"
        )


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_new_user(
    user_data: UserCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    try:
        from api.services.user_service import get_user_by_email
        existing_user = get_user_by_email(db, user_data.email)
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )

        user = create_user(db, user_data)
        return UserResponse.model_validate(user)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Create user error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create user: {str(e)}"
        )


@router.put("/{user_id}", response_model=UserResponse)
def update_user_details(
    user_id: int,
    user_data: UserUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        if current_user["id"] != user_id and current_user["role"] not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not enough permissions"
            )

        user = update_user(db, user_id, user_data)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        return UserResponse.model_validate(user)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Update user error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update user: {str(e)}"
        )


@router.post("/{user_id}/block", response_model=dict)
def block_user_account(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    try:
        user = block_user(db, user_id)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        return {"success": True, "message": "User blocked successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Block user error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to block user: {str(e)}"
        )


@router.post("/{user_id}/unblock", response_model=dict)
def unblock_user_account(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    try:
        user = unblock_user(db, user_id)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        return {"success": True, "message": "User unblocked successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unblock user error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to unblock user: {str(e)}"
        )


@router.delete("/{user_id}", response_model=dict)
def delete_user_account(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    try:
        if current_user["id"] == user_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot delete your own account"
            )

        success = delete_user(db, user_id)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        return {"success": True, "message": "User deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Delete user error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete user: {str(e)}"
        )