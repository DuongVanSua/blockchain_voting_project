from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Index
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from api.database import Base


class Vote(Base):
    __tablename__ = "votes"

    id = Column(Integer, primary_key=True, index=True)
    election_id = Column(Integer, ForeignKey("elections.id"), nullable=True, index=True)
    election_contract_address = Column(String, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    voter_address = Column(String, nullable=False, index=True)
    candidate_id = Column(Integer, nullable=False)
    transaction_hash = Column(String, unique=True, nullable=False, index=True)
    receipt_ipfs_hash = Column(String, nullable=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    election = relationship("Election", back_populates="votes", foreign_keys=[election_id])
    user = relationship("User", back_populates="votes")

    __table_args__ = (
        Index('ix_votes_user_election_contract', 'user_id', 'election_contract_address', unique=True),
    )