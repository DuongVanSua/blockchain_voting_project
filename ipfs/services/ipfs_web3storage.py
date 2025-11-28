class Web3StorageService:
    def __init__(self, token: str):
        self.token = token

    def upload(self, filepath):
        raise NotImplementedError
