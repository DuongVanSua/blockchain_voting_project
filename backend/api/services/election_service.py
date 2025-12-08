from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
from datetime import datetime
from api.models.election import Election, ElectionType, ElectionStatus
from api.models.user import User


def create_election(
    db: Session,
    title: str,
    description: Optional[str],
    election_type: ElectionType,
    start_time: datetime,
    end_time: datetime,
    created_by: int,
    contract_address: Optional[str] = None,
    status: ElectionStatus = ElectionStatus.UPCOMING
) -> Election:
    """Create a new election"""
    election = Election(
        title=title,
        description=description,
        election_type=election_type,
        contract_address=contract_address,
        start_time=start_time,
        end_time=end_time,
        status=status,
        created_by=created_by
    )
    db.add(election)
    db.commit()
    db.refresh(election)
    return election


def get_election(db: Session, election_id: int) -> Optional[Election]:
    """Get election by ID"""
    return db.query(Election).filter(Election.id == election_id).first()


def get_election_by_contract_address(db: Session, contract_address: str) -> Optional[Election]:
    """Get election by contract address"""
    return db.query(Election).filter(Election.contract_address == contract_address).first()


def get_elections(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    status: Optional[ElectionStatus] = None,
    created_by: Optional[int] = None
) -> List[Election]:
    """Get list of elections"""
    query = db.query(Election)
    
    if status:
        query = query.filter(Election.status == status)
    
    if created_by:
        query = query.filter(Election.created_by == created_by)
    
    return query.order_by(desc(Election.created_at)).offset(skip).limit(limit).all()


def update_election_status(
    db: Session,
    election_id: int,
    status: ElectionStatus
) -> Optional[Election]:
    """Update election status"""
    election = get_election(db, election_id)
    if election:
        election.status = status
        db.commit()
        db.refresh(election)
    return election


def update_election_contract_address(
    db: Session,
    election_id: int,
    contract_address: str
) -> Optional[Election]:
    """Update election contract address"""
    election = get_election(db, election_id)
    if election:
        election.contract_address = contract_address
        db.commit()
        db.refresh(election)
    return election

