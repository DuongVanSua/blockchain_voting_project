from pydantic import BaseModel, Field, field_validator
from typing import Optional, List
from datetime import datetime
from api.models.election import ElectionType, ElectionStatus


class CandidateCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    party: Optional[str] = Field(default=None, max_length=255)
    age: Optional[int] = Field(default=None, ge=18)
    bio: Optional[str] = Field(default=None)
    imageHash: Optional[str] = Field(default=None)
    policies: Optional[List[str]] = Field(default=None)


class ElectionCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None)
    electionType: ElectionType
    startTime: datetime
    endTime: datetime
    candidates: List[CandidateCreate] = Field(..., min_items=2)
    bannerHash: Optional[str] = Field(default=None)
    ipfsHash: Optional[str] = Field(default=None, description="IPFS hash of election metadata")
    settings: Optional[dict] = Field(default=None, description="Optional settings dictionary")
    
    @field_validator('settings', mode='before')
    @classmethod
    def validate_settings(cls, v):
        if v is None:
            return None
        if isinstance(v, list):
            return None
        if isinstance(v, dict):
            return v
        return None
    
    class Config:
        json_schema_extra = {
            "example": {
                "title": "Election Title",
                "description": "Election description",
                "electionType": "LOCAL",
                "startTime": "2025-12-11T09:00:00",
                "endTime": "2025-12-12T09:00:00",
                "candidates": [
                    {
                        "name": "Candidate 1",
                        "party": "Party 1",
                        "age": 25,
                        "bio": "Bio",
                        "imageHash": None,
                        "policies": []
                    }
                ],
                "bannerHash": None,
                "settings": {}
            }
        }


class ElectionResponse(BaseModel):
    id: int
    title: str
    description: Optional[str]
    election_type: ElectionType
    contract_address: Optional[str]
    ipfs_hash: Optional[str]
    start_time: datetime
    end_time: datetime
    status: ElectionStatus
    created_by: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

