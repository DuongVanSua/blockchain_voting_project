class NFTStorageService:
    def __init__(self, token: str):
        self.token = token

    def upload(self, payload):
        raise NotImplementedError
