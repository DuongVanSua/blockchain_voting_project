"""KYC service."""
from sqlalchemy.orm import Session
from sqlalchemy import and_
from typing import List, Optional
from datetime import datetime
from api.models.kyc import KYCSubmission, KYCStatus
from api.models.user import User, KYCStatus as UserKYCStatus
from api.schemas.kyc import KYCCreate, KYCApprove, KYCReject


def create_kyc_submission(
    db: Session,
    user_id: int,
    kyc_data: KYCCreate,
    ipfs_hash: Optional[str] = None
) -> KYCSubmission:
    """Create a new KYC submission."""
    kyc = KYCSubmission(
        user_id=user_id,
        national_id=kyc_data.national_id,
        full_name=kyc_data.full_name,
        date_of_birth=kyc_data.date_of_birth,
        address=kyc_data.address,
        email=kyc_data.email,
        phone=kyc_data.phone,
        id_front_hash=kyc_data.id_front_hash,
        id_back_hash=kyc_data.id_back_hash,
        photo_hash=kyc_data.photo_hash,
        ipfs_hash=ipfs_hash,
        status=KYCStatus.PENDING
    )
    db.add(kyc)
    
    # Update user KYC status
    user = db.query(User).filter(User.id == user_id).first()
    if user:
        user.kyc_status = UserKYCStatus.PENDING
    
    db.commit()
    db.refresh(kyc)
    return kyc


def get_kyc_submission(db: Session, kyc_id: int) -> Optional[KYCSubmission]:
    """Get KYC submission by ID."""
    return db.query(KYCSubmission).filter(KYCSubmission.id == kyc_id).first()


def get_user_kyc_submissions(
    db: Session,
    user_id: int,
    status: Optional[KYCStatus] = None
) -> List[KYCSubmission]:
    """Get all KYC submissions for a user."""
    query = db.query(KYCSubmission).filter(KYCSubmission.user_id == user_id)
    if status:
        query = query.filter(KYCSubmission.status == status)
    return query.order_by(KYCSubmission.submitted_at.desc()).all()


def get_pending_kyc_submissions(db: Session, limit: int = 100) -> List[KYCSubmission]:
    """Get all pending KYC submissions."""
    return db.query(KYCSubmission).filter(
        KYCSubmission.status == KYCStatus.PENDING
    ).order_by(KYCSubmission.submitted_at.asc()).limit(limit).all()


def approve_kyc_submission(
    db: Session,
    kyc_id: int,
    reviewer_id: int,
    approval_data: KYCApprove,
    transaction_hash: Optional[str] = None
) -> Optional[KYCSubmission]:
    """Approve a KYC submission."""
    kyc = db.query(KYCSubmission).filter(KYCSubmission.id == kyc_id).first()
    if not kyc:
        return None
    if kyc.status != KYCStatus.PENDING:
        return None
    
    kyc.status = KYCStatus.APPROVED
    kyc.admin_notes = approval_data.admin_notes
    kyc.reviewed_at = datetime.utcnow()
    kyc.reviewed_by = reviewer_id
    if transaction_hash:
        kyc.transaction_hash = transaction_hash
    
    # Update user KYC status
    user = db.query(User).filter(User.id == kyc.user_id).first()
    if user:
        user.kyc_status = UserKYCStatus.APPROVED
    
    db.commit()
    db.refresh(kyc)
    return kyc


def reject_kyc_submission(
    db: Session,
    kyc_id: int,
    reviewer_id: int,
    rejection_data: KYCReject
) -> Optional[KYCSubmission]:
    """Reject a KYC submission."""
    kyc = db.query(KYCSubmission).filter(KYCSubmission.id == kyc_id).first()
    if not kyc:
        return None
    if kyc.status != KYCStatus.PENDING:
        return None
    
    kyc.status = KYCStatus.REJECTED
    kyc.rejected_reason = rejection_data.reason
    kyc.admin_notes = rejection_data.admin_notes
    kyc.reviewed_at = datetime.utcnow()
    kyc.reviewed_by = reviewer_id
    
    # Update user KYC status
    user = db.query(User).filter(User.id == kyc.user_id).first()
    if user:
        user.kyc_status = UserKYCStatus.REJECTED
    
    db.commit()
    db.refresh(kyc)
    return kyc

