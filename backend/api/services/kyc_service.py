from sqlalchemy.orm import Session
from sqlalchemy import and_
from typing import List, Optional
from datetime import datetime, date
from web3 import Web3
from api.models.kyc import KYCSubmission, KYCStatus
from api.models.user import User, KYCStatus as UserKYCStatus, UserRole
from api.schemas.kyc import KYCCreate, KYCApprove, KYCReject
from api.utils.contract_loader import load_contract_config
from api.config import settings
import logging

logger = logging.getLogger(__name__)


def create_kyc_submission(
    db: Session,
    user_id: int,
    kyc_data: KYCCreate,
    ipfs_hash: Optional[str] = None
) -> KYCSubmission:
    kyc = KYCSubmission(
        user_id=user_id,
        national_id=kyc_data.national_id,
        full_name=kyc_data.full_name,
        date_of_birth=kyc_data.date_of_birth,
        address=kyc_data.address,
        email=kyc_data.email,
        phone=kyc_data.phone,
        id_front_hash=kyc_data.id_front_hash,
        id_back_hash=kyc_data.id_back_hash,
        photo_hash=kyc_data.photo_hash,
        ipfs_hash=ipfs_hash,
        status=KYCStatus.PENDING
    )
    db.add(kyc)

    user = db.query(User).filter(User.id == user_id).first()
    if user:
        user.kyc_status = UserKYCStatus.PENDING

    db.commit()
    db.refresh(kyc)
    return kyc


def get_kyc_submission(db: Session, kyc_id: int) -> Optional[KYCSubmission]:
    return db.query(KYCSubmission).filter(KYCSubmission.id == kyc_id).first()


def get_user_kyc_submissions(
    db: Session,
    user_id: int,
    status: Optional[KYCStatus] = None
) -> List[KYCSubmission]:
    query = db.query(KYCSubmission).filter(KYCSubmission.user_id == user_id)
    if status:
        query = query.filter(KYCSubmission.status == status)
    return query.order_by(KYCSubmission.submitted_at.desc()).all()


def get_pending_kyc_submissions(db: Session, limit: int = 100) -> List[KYCSubmission]:
    return db.query(KYCSubmission).filter(
        KYCSubmission.status == KYCStatus.PENDING
    ).order_by(KYCSubmission.submitted_at.asc()).limit(limit).all()


def approve_kyc_submission(
    db: Session,
    kyc_id: int,
    reviewer_id: int,
    approval_data: KYCApprove,
    transaction_hash: Optional[str] = None
) -> Optional[KYCSubmission]:
    kyc = db.query(KYCSubmission).filter(KYCSubmission.id == kyc_id).first()
    if not kyc:
        return None
    if kyc.status != KYCStatus.PENDING:
        return None

    transaction_hash_result = transaction_hash

    if not transaction_hash_result and kyc.ipfs_hash:
        try:
            w3 = Web3(Web3.HTTPProvider(settings.BLOCKCHAIN_RPC_URL))
            if not w3.is_connected():
                logger.warning("Blockchain not connected, skipping voter registration")
            else:
                ipfs_hash = kyc.ipfs_hash
                kyc_hash_bytes32 = w3.keccak(text=ipfs_hash)

                contract_config = load_contract_config()
                if contract_config and "VoterRegistry" in contract_config:
                    contract_address = contract_config["VoterRegistry"].get("address")
                    contract_abi = contract_config["VoterRegistry"].get("abi", [])
                    
                    if contract_address and contract_abi:
                        contract = w3.eth.contract(address=contract_address, abi=contract_abi)
                        
                        admin_private_key = settings.ADMIN_WALLET_PRIVATE_KEY
                        if admin_private_key:
                            try:
                                normalized_key = admin_private_key.strip()
                                if not normalized_key.startswith('0x'):
                                    normalized_key = '0x' + normalized_key
                                account = w3.eth.account.from_key(normalized_key)
                                
                                today = date.today()
                                age = today.year - kyc.date_of_birth.year
                                if (today.month, today.day) < (kyc.date_of_birth.month, kyc.date_of_birth.day):
                                    age -= 1
                                
                                tx_hash = contract.functions.registerVoter(
                                    kyc.national_id,
                                    kyc.full_name,
                                    age,
                                    kyc_hash_bytes32
                                ).transact({
                                    'from': account.address,
                                    'gas': 500000
                                })
                                
                                receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
                                transaction_hash_result = receipt.transactionHash.hex()
                                logger.info(f"Voter registered on blockchain: {transaction_hash_result}")
                                logger.info(f"Transaction Hash: {transaction_hash_result}")
                                logger.info(f"Block Number: {receipt.blockNumber}")
                                logger.info(f"Block Hash: {receipt.blockHash.hex()}")
                                logger.info(f"Gas Used: {receipt.gasUsed}")
                                logger.info(f"KYC Hash (bytes32) stored in VoterRegistry: {kyc_hash_bytes32.hex()}")
                            except Exception as e:
                                logger.error(f"Failed to register voter on blockchain: {e}", exc_info=True)
                        else:
                            logger.warning("ADMIN_WALLET_PRIVATE_KEY not configured, skipping blockchain registration")
                    else:
                        logger.warning("VoterRegistry contract not configured, skipping blockchain registration")
                else:
                    logger.warning("Contract config not loaded, skipping blockchain registration")
        except Exception as e:
            logger.error(f"Error during blockchain registration: {e}", exc_info=True)

    kyc.status = KYCStatus.APPROVED
    kyc.admin_notes = approval_data.admin_notes
    kyc.reviewed_at = datetime.utcnow()
    kyc.reviewed_by = reviewer_id
    if transaction_hash_result:
        kyc.transaction_hash = transaction_hash_result

    user = db.query(User).filter(User.id == kyc.user_id).first()
    if user:
        user.kyc_status = UserKYCStatus.APPROVED

    db.commit()
    db.refresh(kyc)
    return kyc


def reject_kyc_submission(
    db: Session,
    kyc_id: int,
    reviewer_id: int,
    rejection_data: KYCReject
) -> Optional[KYCSubmission]:
    kyc = db.query(KYCSubmission).filter(KYCSubmission.id == kyc_id).first()
    if not kyc:
        return None
    if kyc.status != KYCStatus.PENDING:
        return None

    kyc.status = KYCStatus.REJECTED
    kyc.rejected_reason = rejection_data.reason
    kyc.admin_notes = rejection_data.admin_notes
    kyc.reviewed_at = datetime.utcnow()
    kyc.reviewed_by = reviewer_id

    user = db.query(User).filter(User.id == kyc.user_id).first()
    if user:
        user.kyc_status = UserKYCStatus.REJECTED

    db.commit()
    db.refresh(kyc)
    return kyc