from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
from datetime import datetime
from api.models.election import Election, ElectionType, ElectionStatus
from api.models.user import User
from datetime import timezone


def create_election(
    db: Session,
    title: str,
    description: Optional[str],
    election_type: ElectionType,
    start_time: datetime,
    end_time: datetime,
    created_by: int,
    contract_address: Optional[str] = None,
    ipfs_hash: Optional[str] = None,
    status: ElectionStatus = ElectionStatus.UPCOMING
) -> Election:
    election = Election(
        title=title,
        description=description,
        election_type=election_type,
        contract_address=contract_address,
        ipfs_hash=ipfs_hash,
        start_time=start_time,
        end_time=end_time,
        status=status,
        created_by=created_by
    )
    db.add(election)
    db.commit()
    db.refresh(election)
    return election


def get_election(db: Session, election_id: int, auto_sync: bool = True) -> Optional[Election]:
    election = db.query(Election).filter(Election.id == election_id).first()
    if election and auto_sync:
        sync_election_status_with_time(db, election)
    return election


def get_election_by_contract_address(db: Session, contract_address: str) -> Optional[Election]:
    return db.query(Election).filter(Election.contract_address == contract_address).first()


def get_elections(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    status: Optional[ElectionStatus] = None,
    created_by: Optional[int] = None,
    auto_sync: bool = True
) -> List[Election]:
    if auto_sync:
        sync_all_elections_status(db)
    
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
    election = get_election(db, election_id)
    if election:
        election.contract_address = contract_address
        db.commit()
        db.refresh(election)
    return election


def update_election_ipfs_hash(
    db: Session,
    election_id: int,
    ipfs_hash: str
) -> Optional[Election]:
    election = get_election(db, election_id)
    if election:
        election.ipfs_hash = ipfs_hash
        db.commit()
        db.refresh(election)
    return election


def upsert_election_by_contract_address(
    db: Session,
    contract_address: str,
    ipfs_hash: Optional[str] = None,
    title: Optional[str] = None,
    description: Optional[str] = None,
    election_type: Optional[ElectionType] = None,
    start_time: Optional[datetime] = None,
    end_time: Optional[datetime] = None,
    created_by: Optional[int] = None,
    status: Optional[ElectionStatus] = None
) -> Election:
    election = get_election_by_contract_address(db, contract_address)
    
    if election:
        if ipfs_hash:
            election.ipfs_hash = ipfs_hash
        if title:
            election.title = title
        if description is not None:
            election.description = description
        if election_type:
            election.election_type = election_type
        if start_time:
            election.start_time = start_time
        if end_time:
            election.end_time = end_time
        if status:
            election.status = status
        db.commit()
        db.refresh(election)
    else:
        if not title or not start_time or not end_time or not created_by:
            raise ValueError("Missing required fields for creating new election")
        
        election = create_election(
            db=db,
            title=title,
            description=description,
            election_type=election_type or ElectionType.LOCAL,
            start_time=start_time,
            end_time=end_time,
            created_by=created_by,
            contract_address=contract_address,
            ipfs_hash=ipfs_hash,
            status=status or ElectionStatus.UPCOMING
        )
    
    return election


def sync_election_status_with_time(
    db: Session,
    election: Election,
    current_time: Optional[datetime] = None
) -> Optional[Election]:
    from datetime import timezone
    
    if current_time is None:
        current_time = datetime.now(timezone.utc)
    
    if election.status == ElectionStatus.CANCELLED:
        return election
    
    start_time = election.start_time
    end_time = election.end_time
    
    if start_time is None or end_time is None:
        return election
    
    if start_time.tzinfo is None:
        start_time = start_time.replace(tzinfo=timezone.utc)
    elif start_time.tzinfo != timezone.utc:
        start_time = start_time.astimezone(timezone.utc)
    
    if end_time.tzinfo is None:
        end_time = end_time.replace(tzinfo=timezone.utc)
    elif end_time.tzinfo != timezone.utc:
        end_time = end_time.astimezone(timezone.utc)
    
    if current_time.tzinfo is None:
        current_time = current_time.replace(tzinfo=timezone.utc)
    elif current_time.tzinfo != timezone.utc:
        current_time = current_time.astimezone(timezone.utc)
    
    if current_time < start_time:
        if election.status != ElectionStatus.UPCOMING:
            election.status = ElectionStatus.UPCOMING
            db.commit()
            db.refresh(election)
    elif current_time >= start_time and current_time <= end_time:
        if election.status != ElectionStatus.LIVE:
            election.status = ElectionStatus.LIVE
            db.commit()
            db.refresh(election)
    elif current_time > end_time:
        if election.status != ElectionStatus.CLOSED:
            election.status = ElectionStatus.CLOSED
            db.commit()
            db.refresh(election)
    
    return election


def sync_all_elections_status(db: Session) -> int:
    from datetime import timezone
    import logging
    
    logger = logging.getLogger(__name__)
    
    try:
        now = datetime.now(timezone.utc)
        updated_count = 0
        
        elections = db.query(Election).filter(
            Election.status != ElectionStatus.CANCELLED
        ).all()
        
        for election in elections:
            try:
                old_status = election.status
                sync_election_status_with_time(db, election, now)
                if election.status != old_status:
                    updated_count += 1
            except Exception as e:
                logger.warning(f"Error syncing election {election.id}: {e}", exc_info=True)
                continue
        
        return updated_count
    except Exception as e:
        logger.error(f"Error in sync_all_elections_status: {e}", exc_info=True)
        return 0

