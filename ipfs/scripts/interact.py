"""
Interact with IPFS manager
"""
from pathlib import Path
from scripts.utils.ipfs_helpers import get_ipfs_manager

def main():
    manager = get_ipfs_manager()
    print("interact script placeholder", manager)

if __name__ == "__main__":
    main()
