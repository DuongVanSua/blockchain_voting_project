"""User schemas."""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime
from api.models.user import UserRole, KYCStatus


class UserBase(BaseModel):
    """Base user schema."""
    email: EmailStr
    name: str
    phone: Optional[str] = None


class UserCreate(UserBase):
    """User creation schema."""
    password: str = Field(..., min_length=8)
    role: Optional[UserRole] = UserRole.VOTER


class UserUpdate(BaseModel):
    """User update schema."""
    name: Optional[str] = None
    phone: Optional[str] = None
    wallet_address: Optional[str] = None
    is_active: Optional[bool] = None
    is_blocked: Optional[bool] = None


class UserLogin(BaseModel):
    """User login schema."""
    email: EmailStr
    password: str


class UserResponse(UserBase):
    """User response schema."""
    id: int
    role: UserRole
    wallet_address: Optional[str] = None
    kyc_status: KYCStatus
    is_active: bool
    is_blocked: bool
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True
        use_enum_values = True

