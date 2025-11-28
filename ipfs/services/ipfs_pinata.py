class PinataService:
    def __init__(self, jwt: str):
        self.jwt = jwt

    def pin(self, cid: str) -> bool:
        raise NotImplementedError("Implement Pinata pin")
