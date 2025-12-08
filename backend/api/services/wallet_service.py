from sqlalchemy.orm import Session
from typing import Optional
from eth_account import Account
from eth_utils import to_checksum_address
from cryptography.fernet import Fernet
import base64
import os
from api.models.system_wallet import SystemWallet
from api.models.user import User, UserRole
import logging

logger = logging.getLogger(__name__)

# Path to store encryption key file (if not in env)
_ENCRYPTION_KEY_FILE = os.path.join(os.path.dirname(__file__), "..", "..", ".wallet_encryption_key")

def get_encryption_key():
    """Get or generate encryption key for private keys"""
    # First, try to get from environment variable
    key = os.getenv("WALLET_ENCRYPTION_KEY")
    
    if key:
        # Use key from environment
        key = key.encode() if isinstance(key, str) else key
        return Fernet(key)
    
    # If not in env, try to read from file
    key_file_path = os.path.abspath(_ENCRYPTION_KEY_FILE)
    if os.path.exists(key_file_path):
        try:
            with open(key_file_path, 'rb') as f:
                key = f.read()
            if key:
                logger.info("Using encryption key from file")
                return Fernet(key)
        except Exception as e:
            logger.warning(f"Error reading encryption key file: {e}")
    
    # Generate new key and save to file
    logger.warning("WALLET_ENCRYPTION_KEY not set, generating new key and saving to file")
    key = Fernet.generate_key()
    
    try:
        # Save to file for future use
        os.makedirs(os.path.dirname(key_file_path), exist_ok=True)
        with open(key_file_path, 'wb') as f:
            f.write(key)
        # Set file permissions to be readable only by owner (Unix-like systems)
        try:
            os.chmod(key_file_path, 0o600)
        except (OSError, AttributeError):
            pass  # Windows doesn't support chmod
        logger.info(f"Encryption key saved to: {key_file_path}")
        logger.warning("For production, set WALLET_ENCRYPTION_KEY in environment variables!")
    except Exception as e:
        logger.error(f"Failed to save encryption key to file: {e}")
        logger.warning("Key will be regenerated on next restart. Set WALLET_ENCRYPTION_KEY in environment!")
    
    return Fernet(key)


def encrypt_private_key(private_key: str) -> str:
    """Encrypt private key before storing"""
    try:
        f = get_encryption_key()
        encrypted = f.encrypt(private_key.encode())
        return base64.b64encode(encrypted).decode()
    except Exception as e:
        logger.error(f"Error encrypting private key: {e}")
        raise


def decrypt_private_key(encrypted_key: str) -> str:
    """Decrypt private key from storage"""
    try:
        f = get_encryption_key()
        encrypted = base64.b64decode(encrypted_key.encode())
        decrypted = f.decrypt(encrypted)
        return decrypted.decode()
    except Exception as e:
        logger.error(f"Error decrypting private key: {e}")
        raise


def generate_wallet() -> dict:
    """Generate a new Ethereum wallet"""
    account = Account.create()
    return {
        "address": to_checksum_address(account.address),
        "private_key": account.key.hex()
    }


def create_system_wallet(
    db: Session,
    user_id: int,
    private_key: Optional[str] = None
) -> SystemWallet:
    """Create or update system wallet for user (SUPER_ADMIN)"""
    # Check if user is SUPER_ADMIN
    user = db.query(User).filter(User.id == user_id).first()
    if not user or user.role != UserRole.SUPER_ADMIN:
        raise ValueError("Only SUPER_ADMIN can have system wallet")
    
    # Check if wallet already exists
    existing = db.query(SystemWallet).filter(SystemWallet.user_id == user_id).first()
    
    if existing:
        raise ValueError("System wallet already exists for this user")
    
    # Generate or use provided private key
    if not private_key:
        wallet_data = generate_wallet()
        address = wallet_data["address"]
        private_key = wallet_data["private_key"]
    else:
        # Validate private key
        try:
            account = Account.from_key(private_key)
            address = to_checksum_address(account.address)
        except Exception as e:
            raise ValueError(f"Invalid private key: {str(e)}")
    
    # Encrypt private key
    encrypted_key = encrypt_private_key(private_key)
    
    # Create wallet record
    system_wallet = SystemWallet(
        user_id=user_id,
        wallet_address=address,
        encrypted_private_key=encrypted_key
    )
    db.add(system_wallet)
    
    # Update user's wallet_address
    user.wallet_address = address
    db.commit()
    db.refresh(system_wallet)
    
    return system_wallet


def get_system_wallet(db: Session, user_id: int) -> Optional[SystemWallet]:
    """Get system wallet for user"""
    return db.query(SystemWallet).filter(SystemWallet.user_id == user_id).first()


def delete_system_wallet(db: Session, user_id: int) -> bool:
    """Delete system wallet for user"""
    wallet = get_system_wallet(db, user_id)
    if not wallet:
        return False
    
    # Also clear user's wallet_address
    user = db.query(User).filter(User.id == user_id).first()
    if user:
        user.wallet_address = None
    
    db.delete(wallet)
    db.commit()
    return True


def get_wallet_private_key(db: Session, user_id: int) -> Optional[str]:
    """Get decrypted private key for user (SUPER_ADMIN only)"""
    wallet = get_system_wallet(db, user_id)
    if not wallet:
        return None
    
    try:
        return decrypt_private_key(wallet.encrypted_private_key)
    except Exception as e:
        logger.error(f"Error decrypting private key for user {user_id}: {e}")
        logger.error("This usually means the encryption key has changed. If you set WALLET_ENCRYPTION_KEY, make sure it matches the key used to encrypt the wallet.")
        raise ValueError(f"Failed to decrypt private key. The encryption key may have changed. Original error: {str(e)}")

