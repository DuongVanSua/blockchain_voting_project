from fastapi import APIRouter, Depends, HTTPException, status, Query, Body
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel
from api.database import get_db
from api.schemas.election import ElectionCreate, ElectionResponse, CandidateCreate
from api.models.election import ElectionType, ElectionStatus
from api.services.election_service import (
    create_election,
    get_election,
    get_elections,
    update_election_contract_address
)
from api.services.activity_service import create_activity_log
from api.middleware.auth import get_current_user, require_admin
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/elections", tags=["Elections"])


@router.post("", response_model=ElectionResponse, status_code=status.HTTP_201_CREATED)
def create_election_endpoint(
    election_data: ElectionCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    """Create a new election"""
    try:
        # Validate time
        if election_data.endTime <= election_data.startTime:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="End time must be after start time"
            )
        
        if election_data.startTime <= datetime.now():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Start time must be in the future"
            )
        
        # Validate candidates
        if len(election_data.candidates) < 2:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="At least 2 candidates are required"
            )
        
        # Create election in database
        election = create_election(
            db=db,
            title=election_data.title,
            description=election_data.description,
            election_type=election_data.electionType,
            start_time=election_data.startTime,
            end_time=election_data.endTime,
            created_by=current_user["id"],
            status=ElectionStatus.UPCOMING
        )
        
        # Log activity
        try:
            create_activity_log(
                db=db,
                action="ELECTION_CREATED",
                user_id=current_user["id"],
                details={
                    "election_id": election.id,
                    "title": election.title,
                    "election_type": election_data.electionType.value,
                    "candidate_count": len(election_data.candidates)
                }
            )
        except Exception as e:
            logger.warning(f"Failed to log activity: {e}")
        
        response = ElectionResponse.model_validate(election)
        # Add success flag for frontend
        return {
            "success": True,
            **response.model_dump()
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Create election error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create election: {str(e)}"
        )


@router.get("", response_model=List[ElectionResponse])
def list_elections(
    page: int = Query(1, ge=1),
    limit: int = Query(100, ge=1, le=100),
    status: Optional[ElectionStatus] = Query(None),
    created_by: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get list of elections"""
    skip = (page - 1) * limit
    elections = get_elections(
        db=db,
        skip=skip,
        limit=limit,
        status=status,
        created_by=created_by if current_user["role"] in ["ADMIN", "SUPER_ADMIN"] else current_user["id"]
    )
    return [ElectionResponse.model_validate(e) for e in elections]


@router.get("/{election_id}", response_model=ElectionResponse)
def get_election_endpoint(
    election_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """Get election by ID"""
    election = get_election(db, election_id)
    if not election:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Election not found"
        )
    
    # Check permissions
    if current_user["role"] not in ["ADMIN", "SUPER_ADMIN"] and election.created_by != current_user["id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    
    return ElectionResponse.model_validate(election)


class ContractAddressUpdate(BaseModel):
    contract_address: str


@router.patch("/{election_id}/contract", response_model=ElectionResponse)
def update_election_contract(
    election_id: int,
    update_data: ContractAddressUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    """Update election contract address (after blockchain deployment)"""
    election = update_election_contract_address(db, election_id, update_data.contract_address)
    if not election:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Election not found"
        )
    return ElectionResponse.model_validate(election)

