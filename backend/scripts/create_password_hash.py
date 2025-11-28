#!/usr/bin/env python3
"""
Script to generate password hash for database insertion
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from api.services.auth_service import get_password_hash

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python create_password_hash.py <password>")
        print("\nExample:")
        print("  python create_password_hash.py admin123")
        sys.exit(1)
    
    password = sys.argv[1]
    password_hash = get_password_hash(password)
    
    print(f"\nPassword: {password}")
    print(f"Hash: {password_hash}")
    print(f"\nSQL INSERT statement:")
    print(f"password_hash = '{password_hash}'")
    print()

