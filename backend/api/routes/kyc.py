from fastapi import APIRouter, Depends, HTTPException, status, Query  # type: ignore
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime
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
from api.services.ipfs_service import ipfs_service
from api.services.activity_service import create_activity_log
from api.middleware.auth import get_current_user, require_admin
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/kyc", tags=["KYC"])


@router.post("/submit", response_model=dict, status_code=status.HTTP_201_CREATED)
def submit_kyc(
    kyc_data: KYCCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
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
    
    # Upload KYC metadata to IPFS
    ipfs_hash = None
    try:
        kyc_metadata = {
            "user_id": current_user["id"],
            "full_name": kyc_data.full_name,
            "national_id": kyc_data.national_id,
            "date_of_birth": kyc_data.date_of_birth.isoformat() if kyc_data.date_of_birth else None,
            "address": kyc_data.address,
            "email": kyc_data.email,
            "phone": kyc_data.phone,
            "documents": {
                "id_front_hash": kyc_data.id_front_hash,
                "id_back_hash": kyc_data.id_back_hash,
                "photo_hash": kyc_data.photo_hash,
            },
            "timestamp": datetime.utcnow().isoformat()
        }
        ipfs_result = ipfs_service.upload_json(kyc_metadata, pin=True)
        if ipfs_result.get("success"):
            ipfs_hash = ipfs_result["hash"]
            logger.info(f"KYC metadata uploaded to IPFS: {ipfs_hash}")
        else:
            logger.warning(f"Failed to upload KYC metadata to IPFS: {ipfs_result.get('error')}")
    except Exception as e:
        logger.error(f"Error uploading KYC metadata to IPFS: {e}", exc_info=True)
        # Continue without IPFS hash - KYC submission should still work
    
    kyc = create_kyc_submission(
        db=db,
        user_id=current_user["id"],
        kyc_data=kyc_data,
        ipfs_hash=ipfs_hash
    )
    
    # Log activity
    try:
        create_activity_log(
            db=db,
            action="KYC_SUBMITTED",
            user_id=current_user["id"],
            details={"kyc_id": kyc.id, "national_id": kyc_data.national_id}
        )
    except Exception as e:
        logger.warning(f"Failed to log activity: {e}")
    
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
    kyc = get_kyc_submission(db, kyc_id)
    if not kyc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="KYC submission not found"
        )
    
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
    
    # Log activity
    try:
        create_activity_log(
            db=db,
            action="KYC_APPROVED",
            user_id=kyc.user_id,
            details={"kyc_id": kyc_id, "reviewer_id": current_user["id"]}
        )
    except Exception as e:
        logger.warning(f"Failed to log activity: {e}")
    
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
    
    # Log activity
    try:
        create_activity_log(
            db=db,
            action="KYC_REJECTED",
            user_id=kyc.user_id,
            details={"kyc_id": kyc_id, "reviewer_id": current_user["id"]}
        )
    except Exception as e:
        logger.warning(f"Failed to log activity: {e}")
    
    return {
        "success": True,
        "kyc": KYCResponse.model_validate(kyc).model_dump(),
        "message": "KYC rejected successfully"
    }