from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from api.database import Base


class SystemWallet(Base):
    __tablename__ = "system_wallets"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True, index=True)
    wallet_address = Column(String(255), nullable=False, unique=True, index=True)  # MySQL requires length
    encrypted_private_key = Column(Text, nullable=False)  # Encrypted private key
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    
    user = relationship("User", backref="system_wallet")

