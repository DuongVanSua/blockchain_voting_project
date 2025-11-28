from pathlib import Path

class IPFSManager:
    def __init__(self, config_root: Path):
        self.config_root = config_root

    def upload_document(self, filepath: Path) -> str:
        raise NotImplementedError("Wire up services")
