"""KYC schemas."""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime, date
from api.models.kyc import KYCStatus


class KYCCreate(BaseModel):
    """KYC creation schema."""
    full_name: str = Field(..., min_length=2, max_length=100)
    national_id: str = Field(..., min_length=9, max_length=20)
    date_of_birth: date
    address: str = Field(..., min_length=10, max_length=500)
    email: EmailStr
    phone: Optional[str] = None
    id_front_hash: str = Field(..., description="IPFS hash of ID front image")
    id_back_hash: str = Field(..., description="IPFS hash of ID back image")
    photo_hash: str = Field(..., description="IPFS hash of photo")


class KYCUpdate(BaseModel):
    """KYC update schema."""
    full_name: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None


class KYCApprove(BaseModel):
    """KYC approval schema."""
    admin_notes: Optional[str] = None


class KYCReject(BaseModel):
    """KYC rejection schema."""
    reason: str = Field(..., min_length=10, max_length=500)
    admin_notes: Optional[str] = None


class KYCResponse(BaseModel):
    """KYC response schema."""
    id: int
    user_id: int
    national_id: str
    full_name: str
    date_of_birth: date
    address: str
    email: str
    phone: Optional[str] = None
    id_front_hash: str
    id_back_hash: str
    photo_hash: str
    ipfs_hash: Optional[str] = None
    status: KYCStatus
    admin_notes: Optional[str] = None
    rejected_reason: Optional[str] = None
    transaction_hash: Optional[str] = None
    submitted_at: datetime
    reviewed_at: Optional[datetime] = None
    reviewed_by: Optional[int] = None
    
    class Config:
        from_attributes = True

