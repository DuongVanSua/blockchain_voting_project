from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt  # type: ignore
from passlib.context import CryptContext  # type: ignore
import bcrypt  # type: ignore
from sqlalchemy.orm import Session
from api.config import settings
from api.models.user import User
from api.schemas.auth import TokenData

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        password_bytes = plain_password.encode('utf-8')
        if len(password_bytes) > 72:
            password_bytes = password_bytes[:72]
        
        try:
            return pwd_context.verify(plain_password, hashed_password)
        except (ValueError, Exception):
            try:
                return bcrypt.checkpw(password_bytes, hashed_password.encode('utf-8'))
            except (ValueError, Exception):
                return False
    except (ValueError, Exception) as e:
        return False


def get_password_hash(password: str) -> str:
    """
    Hash password using bcrypt.
    Bcrypt only supports passwords up to 72 bytes, so we truncate if necessary.
    """
    try:
        # Convert password to bytes to check length
        password_bytes = password.encode('utf-8')
        
        # Truncate to 72 bytes if necessary (bcrypt limit)
        if len(password_bytes) > 72:
            # Truncate to 72 bytes
            truncated_bytes = password_bytes[:72]
            # Find the last valid UTF-8 character boundary to avoid breaking multi-byte characters
            while truncated_bytes and truncated_bytes[-1] & 0x80 and not (truncated_bytes[-1] & 0x40):
                truncated_bytes = truncated_bytes[:-1]
            # Decode back to string
            password = truncated_bytes.decode('utf-8', errors='ignore')
        
        # Hash the (possibly truncated) password
        return pwd_context.hash(password)
    except Exception as e:
        # If there's still an error, try direct bcrypt hashing
        import logging
        logger = logging.getLogger(__name__)
        logger.warning(f"Error hashing password with passlib, trying direct bcrypt: {str(e)}")
        
        # Fallback to direct bcrypt hashing
        password_bytes = password.encode('utf-8')
        if len(password_bytes) > 72:
            password_bytes = password_bytes[:72]
        salt = bcrypt.gensalt()
        hashed = bcrypt.hashpw(password_bytes, salt)
        return hashed.decode('utf-8')


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire, "type": "access"})
    encoded_jwt = jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return encoded_jwt


def create_refresh_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(days=settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire, "type": "refresh"})
    encoded_jwt = jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return encoded_jwt


def verify_token(token: str, token_type: str = "access") -> Optional[TokenData]:
    import logging
    logger = logging.getLogger(__name__)
    
    try:
        logger.debug(f"Decoding token with secret key length: {len(settings.JWT_SECRET_KEY)}")
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        logger.debug(f"Token decoded successfully. Payload keys: {list(payload.keys())}")
        
        if payload.get("type") != token_type:
            logger.warning(f"Token type mismatch: expected {token_type}, got {payload.get('type')}")
            return None
        
        user_id_str: str = payload.get("sub")
        email: str = payload.get("email")
        role: str = payload.get("role")
        
        try:
            user_id: int = int(user_id_str) if user_id_str else None
        except (ValueError, TypeError):
            logger.warning(f"Invalid user_id in token: {user_id_str}")
            return None
        
        logger.debug(f"Token data: user_id={user_id}, email={email}, role={role}")
        
        if user_id is None or email is None:
            logger.warning(f"Missing required fields in token: user_id={user_id}, email={email}")
            return None
        
        return TokenData(user_id=user_id, email=email, role=role)
    except JWTError as e:
        logger.warning(f"JWT decode error: {str(e)} (type: {type(e).__name__})")
        return None
    except Exception as e:
        logger.error(f"Unexpected error verifying token: {str(e)} (type: {type(e).__name__})", exc_info=True)
        return None


def authenticate_user(db: Session, email: str, password: str) -> Optional[User]:
    user = db.query(User).filter(User.email == email).first()
    if not user:
        return None
    if not verify_password(password, user.password_hash):
        return None
    if not user.is_active:
        return None
    if user.is_blocked:
        return None
    return user


def get_user_by_email(db: Session, email: str) -> Optional[User]:
    return db.query(User).filter(User.email == email).first()


def get_user_by_id(db: Session, user_id: int) -> Optional[User]:
    return db.query(User).filter(User.id == user_id).first()