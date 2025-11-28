from pathlib import Path

from ipfs.services.ipfs_manager import IPFSManager

def get_ipfs_manager() -> IPFSManager:
    config_root = Path(__file__).resolve().parents[2] / "config"
    return IPFSManager(config_root)
