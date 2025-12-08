from pydantic import BaseModel, Field
from typing import Optional


class WalletCreate(BaseModel):
    """Schema for creating a new system wallet"""
    private_key: Optional[str] = Field(default=None, description="Optional private key to import. If not provided, a new wallet will be generated.")
    
    class Config:
        # Allow empty body
        from_attributes = True


class WalletResponse(BaseModel):
    """Schema for wallet response (without private key)"""
    id: int
    user_id: int
    wallet_address: str
    created_at: str
    
    class Config:
        from_attributes = True


class WalletPrivateKeyResponse(BaseModel):
    """Schema for wallet with private key (only shown once after creation)"""
    id: int
    user_id: int
    wallet_address: str
    private_key: str  # Only shown once after creation/import
    created_at: str
    
    class Config:
        from_attributes = True

