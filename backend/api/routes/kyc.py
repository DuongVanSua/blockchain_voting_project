"""KYC management routes."""
from fastapi import APIRouter, Depends, HTTPException, status, Query  # type: ignore
from sqlalchemy.orm import Session
from typing import Optional, List
from api.database import get_db
from api.schemas.kyc import KYCCreate, KYCResponse, KYCApprove, KYCReject
from api.models.kyc import KYCStatus
from api.services.kyc_service import (
    create_kyc_submission,
    get_kyc_submission,
    get_user_kyc_submissions,
    get_pending_kyc_submissions,
    approve_kyc_submission,
    reject_kyc_submission
)
from api.middleware.auth import get_current_user, require_admin

router = APIRouter(prefix="/api/kyc", tags=["KYC"])


@router.post("/submit", response_model=dict, status_code=status.HTTP_201_CREATED)
def submit_kyc(
    kyc_data: KYCCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Submit KYC application."""
    # Check if user already has pending or approved KYC
    existing_kycs = get_user_kyc_submissions(db, current_user["id"])
    for kyc in existing_kycs:
        if kyc.status == KYCStatus.PENDING:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You already have a pending KYC submission"
            )
        if kyc.status == KYCStatus.APPROVED:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You already have an approved KYC"
            )
    
    # Create KYC submission
    kyc = create_kyc_submission(
        db=db,
        user_id=current_user["id"],
        kyc_data=kyc_data
    )
    
    return {
        "success": True,
        "kyc": KYCResponse.model_validate(kyc).model_dump(),
        "message": "KYC submission created successfully"
    }


@router.get("/status", response_model=dict)
def get_kyc_status(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get current user's KYC status."""
    kyc_submissions = get_user_kyc_submissions(db, current_user["id"])
    
    latest_kyc = kyc_submissions[0] if kyc_submissions else None
    
    return {
        "success": True,
        "status": latest_kyc.status.value if latest_kyc else "NONE",
        "kyc": KYCResponse.model_validate(latest_kyc).model_dump() if latest_kyc else None
    }


@router.get("/submissions", response_model=dict)
def get_my_kyc_submissions(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get all KYC submissions for current user."""
    kyc_submissions = get_user_kyc_submissions(db, current_user["id"])
    
    return {
        "success": True,
        "submissions": [KYCResponse.model_validate(kyc).model_dump() for kyc in kyc_submissions]
    }


@router.get("/pending", response_model=dict)
def get_pending_kyc_applications(
    limit: int = Query(100, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    """Get pending KYC applications (Admin only)."""
    pending_kycs = get_pending_kyc_submissions(db, limit=limit)
    
    return {
        "success": True,
        "submissions": [KYCResponse.model_validate(kyc).model_dump() for kyc in pending_kycs],
        "count": len(pending_kycs)
    }


@router.get("/{kyc_id}", response_model=KYCResponse)
def get_kyc_details(
    kyc_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get KYC submission details."""
    kyc = get_kyc_submission(db, kyc_id)
    if not kyc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="KYC submission not found"
        )
    
    # Users can only view their own KYC unless admin
    if kyc.user_id != current_user["id"] and current_user["role"] not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    return KYCResponse.model_validate(kyc)


@router.post("/{kyc_id}/approve", response_model=dict)
def approve_kyc(
    kyc_id: int,
    approval_data: KYCApprove,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    """Approve KYC submission (Admin only)."""
    kyc = approve_kyc_submission(
        db=db,
        kyc_id=kyc_id,
        reviewer_id=current_user["id"],
        approval_data=approval_data
    )
    
    if not kyc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="KYC submission not found or already processed"
        )
    
    return {
        "success": True,
        "kyc": KYCResponse.model_validate(kyc).model_dump(),
        "message": "KYC approved successfully"
    }


@router.post("/{kyc_id}/reject", response_model=dict)
def reject_kyc(
    kyc_id: int,
    rejection_data: KYCReject,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    """Reject KYC submission (Admin only)."""
    kyc = reject_kyc_submission(
        db=db,
        kyc_id=kyc_id,
        reviewer_id=current_user["id"],
        rejection_data=rejection_data
    )
    
    if not kyc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="KYC submission not found or already processed"
        )
    
    return {
        "success": True,
        "kyc": KYCResponse.model_validate(kyc).model_dump(),
        "message": "KYC rejected successfully"
    }

