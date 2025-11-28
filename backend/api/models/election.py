"""Election model."""
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from api.database import Base


class ElectionType(str, enum.Enum):
    """Election types."""
    PRESIDENTIAL = "PRESIDENTIAL"
    PARLIAMENTARY = "PARLIAMENTARY"
    LOCAL = "LOCAL"
    REFERENDUM = "REFERENDUM"


class ElectionStatus(str, enum.Enum):
    """Election status."""
    UPCOMING = "UPCOMING"
    LIVE = "LIVE"
    CLOSED = "CLOSED"
    CANCELLED = "CANCELLED"


class Election(Base):
    """Election model."""
    __tablename__ = "elections"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False, index=True)
    description = Column(Text, nullable=True)
    election_type = Column(Enum(ElectionType), nullable=False)
    contract_address = Column(String, unique=True, nullable=True, index=True)
    start_time = Column(DateTime(timezone=True), nullable=False, index=True)
    end_time = Column(DateTime(timezone=True), nullable=False, index=True)
    status = Column(Enum(ElectionStatus), default=ElectionStatus.UPCOMING, nullable=False, index=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    
    # Relationships
    creator = relationship("User", back_populates="created_elections", foreign_keys=[created_by])
    votes = relationship("Vote", back_populates="election", cascade="all, delete-orphan")

