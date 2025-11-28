"""KYC submission model."""
from sqlalchemy import Column, Integer, String, Date, DateTime, ForeignKey, Text, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from api.database import Base


class KYCStatus(str, enum.Enum):
    """KYC status."""
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class KYCSubmission(Base):
    """KYC submission model."""
    __tablename__ = "kyc_submissions"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    national_id = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    date_of_birth = Column(Date, nullable=False)
    address = Column(Text, nullable=False)
    email = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    id_front_hash = Column(String, nullable=False)
    id_back_hash = Column(String, nullable=False)
    photo_hash = Column(String, nullable=False)
    ipfs_hash = Column(String, nullable=True)
    status = Column(Enum(KYCStatus), default=KYCStatus.PENDING, nullable=False, index=True)
    admin_notes = Column(Text, nullable=True)
    rejected_reason = Column(Text, nullable=True)
    transaction_hash = Column(String, nullable=True)
    submitted_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    reviewed_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    # Relationships
    user = relationship("User", back_populates="kyc_submissions", foreign_keys=[user_id])
    reviewer = relationship("User", foreign_keys=[reviewed_by])

