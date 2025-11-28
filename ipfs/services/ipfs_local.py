class LocalIPFSService:
    def __init__(self, api_url: str):
        self.api_url = api_url

    def upload(self, filepath):
        raise NotImplementedError("Implement local IPFS upload")
