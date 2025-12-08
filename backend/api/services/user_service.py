from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional
from api.models.user import User, UserRole, KYCStatus
from api.schemas.user import UserCreate, UserUpdate
from api.services.auth_service import get_password_hash


def create_user(db: Session, user_data: UserCreate) -> User:
    user = User(
        email=user_data.email,
        password_hash=get_password_hash(user_data.password),
        name=user_data.name,
        phone=user_data.phone,
        role=user_data.role or UserRole.VOTER,
        kyc_status=KYCStatus.NONE
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def get_user(db: Session, user_id: int) -> Optional[User]:
    return db.query(User).filter(User.id == user_id).first()


def get_user_by_email(db: Session, email: str) -> Optional[User]:
    return db.query(User).filter(User.email == email).first()


def get_users(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    role: Optional[UserRole] = None,
    kyc_status: Optional[KYCStatus] = None,
    search: Optional[str] = None,
    is_active: Optional[bool] = None,
    is_blocked: Optional[bool] = None
) -> List[User]:
    query = db.query(User)
    
    if role:
        query = query.filter(User.role == role)
    if kyc_status:
        query = query.filter(User.kyc_status == kyc_status)
    if search:
        # Use LIKE for MySQL compatibility (ilike is PostgreSQL only)
        search_filter = or_(
            User.name.like(f"%{search}%"),
            User.email.like(f"%{search}%")
        )
        query = query.filter(search_filter)
    if is_active is not None:
        query = query.filter(User.is_active == is_active)
    if is_blocked is not None:
        query = query.filter(User.is_blocked == is_blocked)
    
    return query.offset(skip).limit(limit).all()


def update_user(db: Session, user_id: int, user_data: UserUpdate) -> Optional[User]:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return None
    
    if user_data.name is not None:
        user.name = user_data.name
    if user_data.phone is not None:
        user.phone = user_data.phone
    if user_data.wallet_address is not None:
        user.wallet_address = user_data.wallet_address
    if user_data.is_active is not None:
        user.is_active = user_data.is_active
    if user_data.is_blocked is not None:
        user.is_blocked = user_data.is_blocked
    
    db.commit()
    db.refresh(user)
    return user


def block_user(db: Session, user_id: int) -> Optional[User]:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return None
    user.is_blocked = True
    db.commit()
    db.refresh(user)
    return user


def unblock_user(db: Session, user_id: int) -> Optional[User]:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return None
    user.is_blocked = False
    db.commit()
    db.refresh(user)
    return user


def delete_user(db: Session, user_id: int) -> bool:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return False
    db.delete(user)
    db.commit()
    return True