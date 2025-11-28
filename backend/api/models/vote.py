"""Vote model."""
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Index
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from api.database import Base


class Vote(Base):
    """Vote model."""
    __tablename__ = "votes"
    
    id = Column(Integer, primary_key=True, index=True)
    election_id = Column(Integer, ForeignKey("elections.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    voter_address = Column(String, nullable=False, index=True)
    candidate_id = Column(Integer, nullable=False)
    transaction_hash = Column(String, unique=True, nullable=False, index=True)
    receipt_ipfs_hash = Column(String, nullable=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    
    # Relationships
    election = relationship("Election", back_populates="votes")
    user = relationship("User", back_populates="votes")
    
    # Unique constraint: one vote per user per election
    __table_args__ = (
        Index('ix_votes_user_election', 'user_id', 'election_id', unique=True),
    )

