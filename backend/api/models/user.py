"""User model."""
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from api.database import Base


class UserRole(str, enum.Enum):
    """User roles."""
    VOTER = "VOTER"
    ADMIN = "ADMIN"
    AUDITOR = "AUDITOR"
    SUPER_ADMIN = "SUPER_ADMIN"


class KYCStatus(str, enum.Enum):
    """KYC status."""
    NONE = "NONE"
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class User(Base):
    """User model."""
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    name = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    role = Column(Enum(UserRole), default=UserRole.VOTER, nullable=False)
    wallet_address = Column(String, nullable=True, unique=True, index=True)
    kyc_status = Column(Enum(KYCStatus), default=KYCStatus.NONE, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    is_blocked = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    
    # Relationships
    kyc_submissions = relationship(
        "KYCSubmission", 
        back_populates="user", 
        foreign_keys="KYCSubmission.user_id",
        cascade="all, delete-orphan"
    )
    votes = relationship("Vote", back_populates="user", cascade="all, delete-orphan")
    activity_logs = relationship("ActivityLog", back_populates="user", cascade="all, delete-orphan")
    created_elections = relationship("Election", back_populates="creator", foreign_keys="Election.created_by")

