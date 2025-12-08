from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from typing import Optional
import json
from api.database import get_db
from api.middleware.auth import get_current_user, require_super_admin
from api.services.wallet_service import (
    create_system_wallet,
    get_system_wallet,
    get_wallet_private_key,
    delete_system_wallet
)
from api.schemas.wallet import WalletCreate, WalletResponse, WalletPrivateKeyResponse
from api.services.activity_service import create_activity_log
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/wallet", tags=["wallet"])


@router.post("/system/create", response_model=WalletPrivateKeyResponse, status_code=status.HTTP_201_CREATED)
async def create_system_wallet_endpoint(
    request: Request,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_super_admin)
):
    """
    Create a new system wallet for SUPER_ADMIN.
    Private key will only be shown once after creation.
    """
    try:
        # Parse request body manually to handle empty body
        try:
            body_json = await request.json()
            # Ensure body_json is a dict, not a string
            if isinstance(body_json, dict) and body_json:
                wallet_data = WalletCreate(**body_json)
            elif isinstance(body_json, str) and body_json.strip():
                # If it's a string, try to parse it
                try:
                    parsed = json.loads(body_json)
                    wallet_data = WalletCreate(**parsed) if isinstance(parsed, dict) else WalletCreate()
                except json.JSONDecodeError:
                    wallet_data = WalletCreate()
            else:
                # Empty body or None
                wallet_data = WalletCreate()
        except (json.JSONDecodeError, ValueError, TypeError) as e:
            # Empty body or invalid JSON - create default wallet
            logger.warning(f"Error parsing wallet request body: {e}, creating default wallet")
            wallet_data = WalletCreate()
        
        # Check if wallet already exists
        existing = get_system_wallet(db, current_user["id"])
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="System wallet already exists for this user"
            )
        
        # Create wallet
        system_wallet = create_system_wallet(
            db=db,
            user_id=current_user["id"],
            private_key=wallet_data.private_key
        )
        
        # Get private key (only shown once)
        private_key = get_wallet_private_key(db, current_user["id"])
        
        # Log activity
        try:
            create_activity_log(
                db=db,
                action="SYSTEM_WALLET_CREATED",
                user_id=current_user["id"],
                details={
                    "wallet_address": system_wallet.wallet_address
                }
            )
        except Exception as e:
            logger.warning(f"Failed to log activity: {e}")
        
        return WalletPrivateKeyResponse(
            id=system_wallet.id,
            user_id=system_wallet.user_id,
            wallet_address=system_wallet.wallet_address,
            private_key=private_key or "",
            created_at=system_wallet.created_at.isoformat()
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"Error creating system wallet: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create system wallet: {str(e)}"
        )


@router.get("/system", response_model=WalletResponse)
def get_system_wallet_endpoint(
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_super_admin)
):
    """Get system wallet info (without private key)"""
    wallet = get_system_wallet(db, current_user["id"])
    if not wallet:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="System wallet not found. Please create one first."
        )
    
    return WalletResponse(
        id=wallet.id,
        user_id=wallet.user_id,
        wallet_address=wallet.wallet_address,
        created_at=wallet.created_at.isoformat()
    )


@router.get("/system/private-key", response_model=dict)
def get_system_wallet_private_key_endpoint(
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_super_admin)
):
    """
    Get private key for system wallet.
    WARNING: This should only be used for initial setup or recovery.
    """
    wallet = get_system_wallet(db, current_user["id"])
    if not wallet:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="System wallet not found"
        )
    
    try:
        private_key = get_wallet_private_key(db, current_user["id"])
        if not private_key:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to decrypt private key"
            )
    except ValueError as e:
        # Encryption key changed, cannot decrypt
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Cannot decrypt wallet. The encryption key may have changed. Please delete the old wallet and create a new one. Error: {str(e)}"
        )
    
    # Log activity for security
    try:
        create_activity_log(
            db=db,
            action="SYSTEM_WALLET_PRIVATE_KEY_ACCESSED",
            user_id=current_user["id"],
            details={
                "wallet_address": wallet.wallet_address
            }
        )
    except Exception as e:
        logger.warning(f"Failed to log activity: {e}")
    
    return {
        "wallet_address": wallet.wallet_address,
        "private_key": private_key,
        "warning": "Keep this private key secure. It will not be shown again."
    }


@router.delete("/system", status_code=status.HTTP_200_OK)
def delete_system_wallet_endpoint(
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_super_admin)
):
    """Delete system wallet (useful when encryption key changed and wallet cannot be decrypted)"""
    wallet = get_system_wallet(db, current_user["id"])
    if not wallet:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="System wallet not found"
        )
    
    # Delete wallet
    deleted = delete_system_wallet(db, current_user["id"])
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete system wallet"
        )
    
    # Log activity
    try:
        create_activity_log(
            db=db,
            action="SYSTEM_WALLET_DELETED",
            user_id=current_user["id"],
            details={"wallet_address": wallet.wallet_address}
        )
    except Exception as e:
        logger.warning(f"Failed to log activity: {e}")
    
    return {
        "message": "System wallet deleted successfully. You can create a new one.",
        "deleted_wallet_address": wallet.wallet_address
    }

