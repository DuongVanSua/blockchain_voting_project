from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from api.database import get_db
from api.middleware.auth import require_admin
from api.services.dashboard_service import get_dashboard_statistics
from api.schemas.dashboard import DashboardStatistics
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/statistics", response_model=DashboardStatistics)
def get_statistics(
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    """Get dashboard statistics (ADMIN only)"""
    try:
        stats = get_dashboard_statistics(db)
        return DashboardStatistics(**stats)
    except Exception as e:
        logger.error(f"Error fetching dashboard statistics: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch statistics: {str(e)}"
        )

