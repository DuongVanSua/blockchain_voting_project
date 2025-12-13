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
    get_election_by_contract_address,
    update_election_contract_address,
    update_election_ipfs_hash,
    upsert_election_by_contract_address
)
from api.services.activity_service import create_activity_log
from api.middleware.auth import get_current_user, require_admin
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/elections", tags=["Elections"])


@router.post("", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_election_endpoint(
    election_data: ElectionCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    try:
        if election_data.settings is not None:
            if not isinstance(election_data.settings, dict):
                election_data.settings = None
            elif isinstance(election_data.settings, list):
                election_data.settings = None
        
        if isinstance(election_data.electionType, str):
            election_type_upper = election_data.electionType.upper()
            if election_type_upper in ['PRESIDENTIAL', 'PARLIAMENTARY', 'LOCAL', 'REFERENDUM']:
                election_data.electionType = ElectionType[election_type_upper]
            else:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid electionType: {election_data.electionType}. Must be one of: PRESIDENTIAL, PARLIAMENTARY, LOCAL, REFERENDUM"
                )
        from datetime import timezone
        
        start_time = election_data.startTime
        end_time = election_data.endTime
        now = datetime.now(timezone.utc)
        
        if start_time.tzinfo is None:
            start_time = start_time.replace(tzinfo=timezone.utc)
        elif start_time.tzinfo != timezone.utc:
            start_time = start_time.astimezone(timezone.utc)
        
        if end_time.tzinfo is None:
            end_time = end_time.replace(tzinfo=timezone.utc)
        elif end_time.tzinfo != timezone.utc:
            end_time = end_time.astimezone(timezone.utc)
        
        if end_time <= start_time:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="End time must be after start time"
            )

        from datetime import timedelta
        min_start_time = now + timedelta(minutes=1)
        
        if start_time <= min_start_time:
            time_diff_seconds = (min_start_time - start_time).total_seconds()
            if time_diff_seconds > 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Start time must be at least 1 minute in the future. Current time: {now.strftime('%Y-%m-%d %H:%M:%S UTC')}, Start time: {start_time.strftime('%Y-%m-%d %H:%M:%S UTC')}"
                )
            else:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Start time must be in the future"
                )

        if len(election_data.candidates) < 2:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="At least 2 candidates are required"
            )

        election = create_election(
            db=db,
            title=election_data.title,
            description=election_data.description,
            election_type=election_data.electionType,
            start_time=start_time,
            end_time=end_time,
            created_by=current_user["id"],
            ipfs_hash=election_data.ipfsHash,
            status=ElectionStatus.UPCOMING
        )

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
    try:
        skip = (page - 1) * limit
        elections = get_elections(
            db=db,
            skip=skip,
            limit=limit,
            status=status,
            created_by=created_by if current_user["role"] in ["ADMIN", "SUPER_ADMIN"] else current_user["id"]
        )
        return [ElectionResponse.model_validate(e) for e in elections]
    except Exception as e:
        logger.error(f"List elections error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch elections: {str(e)}"
        )


@router.get("/{election_id}", response_model=ElectionResponse)
def get_election_endpoint(
    election_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        election = get_election(db, election_id, auto_sync=True)
        if not election:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Election not found"
            )

        if current_user["role"] not in ["ADMIN", "SUPER_ADMIN"] and election.created_by != current_user["id"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not enough permissions"
            )

        return ElectionResponse.model_validate(election)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get election error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch election: {str(e)}"
        )


class ContractAddressUpdate(BaseModel):
    contract_address: str


class IPFSHashUpdate(BaseModel):
    ipfs_hash: str


@router.patch("/{election_id}/contract", response_model=ElectionResponse)
def update_election_contract(
    election_id: int,
    update_data: ContractAddressUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    try:
        election = update_election_contract_address(db, election_id, update_data.contract_address)
        if not election:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Election not found"
            )
        return ElectionResponse.model_validate(election)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Update election contract error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update election contract: {str(e)}"
        )


@router.patch("/{election_id}/ipfs", response_model=ElectionResponse)
def update_election_ipfs(
    election_id: int,
    update_data: IPFSHashUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    try:
        election = update_election_ipfs_hash(db, election_id, update_data.ipfs_hash)
        if not election:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Election not found"
            )
        return ElectionResponse.model_validate(election)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Update election IPFS hash error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update election IPFS hash: {str(e)}"
        )


@router.post("/by-contract/{contract_address}/ipfs", response_model=ElectionResponse)
def upsert_election_ipfs_by_contract(
    contract_address: str,
    ipfs_hash: str = Body(..., embed=True),
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    try:
        election = upsert_election_by_contract_address(
            db=db,
            contract_address=contract_address,
            ipfs_hash=ipfs_hash,
            created_by=current_user.get("id")
        )
        if not election:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Election not found"
            )
        return ElectionResponse.model_validate(election)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Upsert election IPFS by contract error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to upsert election IPFS: {str(e)}"
        )


@router.get("/by-contract/{contract_address}", response_model=ElectionResponse)
def get_election_by_contract(
    contract_address: str,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    try:
        election = get_election_by_contract_address(db, contract_address)
        if not election:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Election not found"
            )
        return ElectionResponse.model_validate(election)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get election by contract error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get election: {str(e)}"
        )


@router.post("/{election_id}/pause", response_model=dict)
def pause_election(
    election_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    try:
        election = get_election(db, election_id)
        if not election:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Election not found"
            )

        if not election.contract_address:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Election contract not deployed"
            )

        from api.services.blockchain_service import pause_election_on_blockchain
        result = pause_election_on_blockchain(election.contract_address, db)
        
        if not result.get("success"):
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=result.get("error", "Failed to pause election on blockchain")
            )

        try:
            create_activity_log(
                db=db,
                action="ELECTION_PAUSED",
                user_id=current_user["id"],
                details={
                    "election_id": election.id,
                    "title": election.title,
                    "transaction_hash": result.get("transactionHash")
                }
            )
        except Exception as e:
            logger.warning(f"Failed to log activity: {e}")

        return {
            "success": True,
            "message": "Election paused successfully",
            "transactionHash": result.get("transactionHash")
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Pause election error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to pause election: {str(e)}"
        )


@router.post("/{election_id}/resume", response_model=dict)
def resume_election(
    election_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_admin)
):
    try:
        election = get_election(db, election_id)
        if not election:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Election not found"
            )

        if not election.contract_address:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Election contract not deployed"
            )

        from api.services.blockchain_service import resume_election_on_blockchain
        result = resume_election_on_blockchain(election.contract_address, db)
        
        if not result.get("success"):
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=result.get("error", "Failed to resume election on blockchain")
            )

        try:
            create_activity_log(
                db=db,
                action="ELECTION_RESUMED",
                user_id=current_user["id"],
                details={
                    "election_id": election.id,
                    "title": election.title,
                    "transaction_hash": result.get("transactionHash")
                }
            )
        except Exception as e:
            logger.warning(f"Failed to log activity: {e}")

        return {
            "success": True,
            "message": "Election resumed successfully",
            "transactionHash": result.get("transactionHash")
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Resume election error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to resume election: {str(e)}"
        )

