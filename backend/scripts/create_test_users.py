#!/usr/bin/env python3
"""
Script to create test users with proper password hashes
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from api.database import SessionLocal, init_db
from api.models.user import User, UserRole, KYCStatus
from api.services.auth_service import get_password_hash

def create_test_users():
    """Create test users."""
    init_db()
    db = SessionLocal()
    
    try:
        # Check if users already exist
        existing_admin = db.query(User).filter(User.email == "admin@votingsystem.com").first()
        if existing_admin:
            print("Users already exist. Updating passwords...")
            # Update passwords
            existing_admin.password_hash = get_password_hash("admin123")
            db.commit()
            print("[OK] Updated admin password")
        else:
            # Create admin user
            admin = User(
                email="admin@votingsystem.com",
                password_hash=get_password_hash("admin123"),
                name="System Administrator",
                role=UserRole.SUPER_ADMIN,
                kyc_status=KYCStatus.APPROVED,
                is_active=True
            )
            db.add(admin)
            db.commit()
            db.refresh(admin)
            print(f"[OK] Created admin user: {admin.email} (ID: {admin.id})")
        
        # Create voter users
        voters = [
            {
                "email": "voter1@example.com",
                "password": "voter123",
                "name": "Nguyễn Văn A",
                "phone": "0123456789",
                "kyc_status": KYCStatus.APPROVED
            },
            {
                "email": "voter2@example.com",
                "password": "voter123",
                "name": "Trần Thị B",
                "phone": "0987654321",
                "kyc_status": KYCStatus.PENDING
            },
            {
                "email": "voter3@example.com",
                "password": "voter123",
                "name": "Lê Văn C",
                "phone": "0111222333",
                "kyc_status": KYCStatus.NONE
            }
        ]
        
        for voter_data in voters:
            existing = db.query(User).filter(User.email == voter_data["email"]).first()
            if existing:
                existing.password_hash = get_password_hash(voter_data["password"])
                db.commit()
                print(f"[OK] Updated voter: {voter_data['email']}")
            else:
                voter = User(
                    email=voter_data["email"],
                    password_hash=get_password_hash(voter_data["password"]),
                    name=voter_data["name"],
                    phone=voter_data["phone"],
                    role=UserRole.VOTER,
                    kyc_status=voter_data["kyc_status"],
                    is_active=True
                )
                db.add(voter)
                db.commit()
                db.refresh(voter)
                print(f"[OK] Created voter: {voter.email} (ID: {voter.id})")
        
        # Create auditor user
        existing_auditor = db.query(User).filter(User.email == "auditor@votingsystem.com").first()
        if existing_auditor:
            existing_auditor.password_hash = get_password_hash("auditor123")
            db.commit()
            print("[OK] Updated auditor password")
        else:
            auditor = User(
                email="auditor@votingsystem.com",
                password_hash=get_password_hash("auditor123"),
                name="Auditor User",
                role=UserRole.AUDITOR,
                kyc_status=KYCStatus.APPROVED,
                is_active=True
            )
            db.add(auditor)
            db.commit()
            db.refresh(auditor)
            print(f"[OK] Created auditor: {auditor.email} (ID: {auditor.id})")
        
        print("\n[OK] All test users created/updated successfully!")
        print("\n[INFO] Login Credentials:")
        print("   Admin:   admin@votingsystem.com / admin123")
        print("   Voter1:  voter1@example.com / voter123")
        print("   Voter2:  voter2@example.com / voter123")
        print("   Voter3:  voter3@example.com / voter123")
        print("   Auditor: auditor@votingsystem.com / auditor123")
        
        return True
        
    except Exception as e:
        print(f"[ERROR] Error: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
        return False
    finally:
        db.close()

if __name__ == "__main__":
    create_test_users()

