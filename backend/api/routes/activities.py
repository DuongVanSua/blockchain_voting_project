from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional
from api.database import get_db
from fastapi import HTTPException, status
from api.services.activity_service import (
    get_activities, 
    get_activity_count, 
    delete_activity_log,
    delete_all_activities
)
from api.middleware.auth import get_current_user, require_admin
from api.models.activity_log import ActivityLog

router = APIRouter(prefix="/api/activities", tags=["Activities"])


@router.get("")
def list_activities(
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=100),
    user_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get recent activities"""
    skip = (page - 1) * limit
    
    activities = get_activities(db=db, limit=limit, skip=skip, user_id=user_id)
    total = get_activity_count(db=db, user_id=user_id)
    
    # Format activities for frontend
    formatted_activities = []
    for activity in activities:
        # Map action to Vietnamese message
        action_messages = {
            'USER_REGISTERED': 'Người dùng mới đã đăng ký',
            'USER_LOGIN': 'Người dùng đã đăng nhập',
            'KYC_SUBMITTED': 'KYC đã được nộp',
            'KYC_APPROVED': 'KYC đã được phê duyệt',
            'KYC_REJECTED': 'KYC đã bị từ chối',
            'ELECTION_CREATED': 'Cuộc bầu cử mới đã được tạo',
            'ELECTION_STARTED': 'Cuộc bầu cử đã bắt đầu',
            'ELECTION_ENDED': 'Cuộc bầu cử đã kết thúc',
            'VOTE_CAST': 'Cử tri mới đã bỏ phiếu',
            'VOTE_VERIFIED': 'Giao dịch đã được xác minh',
            'WALLET_CONNECTED': 'Ví đã được kết nối',
        }
        
        message = action_messages.get(activity.action, activity.action)
        
        # Get user name if available
        user_name = None
        if activity.user:
            user_name = activity.user.name
        
        # Format timestamp
        timestamp = activity.timestamp.strftime('%H:%M:%S %d/%m/%Y') if activity.timestamp else None
        
        formatted_activities.append({
            'id': activity.id,
            'message': message,
            'type': activity.action.lower().split('_')[0] if '_' in activity.action else activity.action.lower(),
            'timestamp': timestamp,
            'user_name': user_name,
            'details': activity.details or {}
        })
    
    return {
        'success': True,
        'activities': formatted_activities,
        'total': total,
        'page': page,
        'limit': limit
    }


@router.delete("/{activity_id}")
def delete_activity(
    activity_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    """Delete a specific activity (Admin only)"""
    success = delete_activity_log(db, activity_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Activity not found"
        )
    return {"success": True, "message": "Activity deleted successfully"}


@router.delete("")
def clear_activities(
    action: Optional[str] = Query(None, description="Optional: delete only activities with this action"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    """Delete all activities, optionally filtered by action (Admin only)"""
    count = delete_all_activities(db, action)
    return {
        "success": True,
        "message": f"Deleted {count} activity log(s)",
        "deleted_count": count
    }

