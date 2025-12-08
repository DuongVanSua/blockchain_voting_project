from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
from datetime import datetime
from api.models.activity_log import ActivityLog
from api.models.user import User


def create_activity_log(
    db: Session,
    action: str,
    user_id: Optional[int] = None,
    details: Optional[dict] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> ActivityLog:
    """Create a new activity log entry"""
    activity = ActivityLog(
        user_id=user_id,
        action=action,
        details=details or {},
        ip_address=ip_address,
        user_agent=user_agent,
        timestamp=datetime.utcnow()
    )
    db.add(activity)
    db.commit()
    db.refresh(activity)
    return activity


def get_activities(
    db: Session,
    limit: int = 50,
    skip: int = 0,
    user_id: Optional[int] = None
) -> List[ActivityLog]:
    """Get recent activities"""
    query = db.query(ActivityLog)
    
    if user_id:
        query = query.filter(ActivityLog.user_id == user_id)
    
    activities = query.order_by(desc(ActivityLog.timestamp)).offset(skip).limit(limit).all()
    return activities


def get_activity_count(db: Session, user_id: Optional[int] = None) -> int:
    """Get total count of activities"""
    query = db.query(ActivityLog)
    
    if user_id:
        query = query.filter(ActivityLog.user_id == user_id)
    
    return query.count()


def delete_activity_log(db: Session, activity_id: int) -> bool:
    """Delete a specific activity log"""
    activity = db.query(ActivityLog).filter(ActivityLog.id == activity_id).first()
    if activity:
        db.delete(activity)
        db.commit()
        return True
    return False


def delete_all_activities(db: Session, action: Optional[str] = None) -> int:
    """Delete all activities, optionally filtered by action"""
    query = db.query(ActivityLog)
    
    if action:
        query = query.filter(ActivityLog.action == action)
    
    count = query.count()
    query.delete(synchronize_session=False)
    db.commit()
    return count

