from sqlalchemy.orm import Session
from sqlalchemy import func, or_, and_
from api.models.user import User, UserRole, KYCStatus
from api.models.election import Election, ElectionStatus
from datetime import datetime, timezone
import logging

logger = logging.getLogger(__name__)


def get_dashboard_statistics(db: Session) -> dict:
    """Get dashboard statistics"""
    try:
        # User statistics
        total_users = db.query(func.count(User.id)).scalar() or 0
        
        approved_kyc = db.query(func.count(User.id)).filter(
            User.kyc_status == KYCStatus.APPROVED
        ).scalar() or 0
        
        pending_kyc = db.query(func.count(User.id)).filter(
            User.kyc_status == KYCStatus.PENDING
        ).scalar() or 0
        
        rejected_kyc = db.query(func.count(User.id)).filter(
            User.kyc_status == KYCStatus.REJECTED
        ).scalar() or 0
        
        # Role statistics
        voters_count = db.query(func.count(User.id)).filter(
            User.role == UserRole.VOTER
        ).scalar() or 0
        
        admins_count = db.query(func.count(User.id)).filter(
            User.role.in_([UserRole.ADMIN, UserRole.SUPER_ADMIN])
        ).scalar() or 0
        
        auditors_count = db.query(func.count(User.id)).filter(
            User.role == UserRole.AUDITOR
        ).scalar() or 0
        
        # Election statistics
        total_elections = db.query(func.count(Election.id)).scalar() or 0
        
        # Get current time (timezone-aware)
        now = datetime.now(timezone.utc)
        
        # Active elections: 
        # - Status is LIVE, OR
        # - Current time is between start_time and end_time (and status is not CANCELLED or CLOSED)
        active_elections = db.query(func.count(Election.id)).filter(
            or_(
                Election.status == ElectionStatus.LIVE,
                and_(
                    Election.start_time <= now,
                    Election.end_time >= now,
                    Election.status != ElectionStatus.CANCELLED,
                    Election.status != ElectionStatus.CLOSED
                )
            )
        ).scalar() or 0
        
        # Completed elections (end_time < current time and status is not CANCELLED)
        completed_elections = db.query(func.count(Election.id)).filter(
            and_(
                Election.end_time < now,
                Election.status != ElectionStatus.CANCELLED
            )
        ).scalar() or 0
        
        # Get list of active elections for details
        active_elections_list = db.query(Election).filter(
            or_(
                Election.status == ElectionStatus.LIVE,
                and_(
                    Election.start_time <= now,
                    Election.end_time >= now,
                    Election.status != ElectionStatus.CANCELLED,
                    Election.status != ElectionStatus.CLOSED
                )
            )
        ).order_by(Election.start_time.desc()).all()
        
        # Log for debugging
        logger.debug(f"Election stats - Total: {total_elections}, Active: {active_elections}, Completed: {completed_elections}, Now: {now}")
        if active_elections_list:
            logger.debug(f"Active elections: {[{'id': e.id, 'title': e.title, 'start': e.start_time, 'end': e.end_time} for e in active_elections_list]}")
        
        return {
            "total_users": total_users,
            "approved_kyc": approved_kyc,
            "pending_kyc": pending_kyc,
            "rejected_kyc": rejected_kyc,
            "total_elections": total_elections,
            "active_elections": active_elections,
            "completed_elections": completed_elections,
            "voters_count": voters_count,
            "admins_count": admins_count,
            "auditors_count": auditors_count,
            "active_elections_list": [
                {
                    "id": e.id,
                    "title": e.title,
                    "start_time": e.start_time,
                    "end_time": e.end_time,
                    "status": e.status.value if hasattr(e.status, 'value') else str(e.status)
                }
                for e in active_elections_list
            ] if active_elections_list else []
        }
    except Exception as e:
        logger.error(f"Error getting dashboard statistics: {e}", exc_info=True)
        # Return default values on error
        return {
            "total_users": 0,
            "approved_kyc": 0,
            "pending_kyc": 0,
            "rejected_kyc": 0,
            "total_elections": 0,
            "active_elections": 0,
            "completed_elections": 0,
            "voters_count": 0,
            "admins_count": 0,
            "auditors_count": 0,
        }

