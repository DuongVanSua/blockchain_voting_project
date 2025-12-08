from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from api.models.election import ElectionType, ElectionStatus


class CandidateCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    party: Optional[str] = Field(None, max_length=255)
    age: Optional[int] = Field(None, ge=18)
    bio: Optional[str] = None
    imageHash: Optional[str] = None
    policies: Optional[List[str]] = None


class ElectionCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    electionType: ElectionType
    startTime: datetime
    endTime: datetime
    candidates: List[CandidateCreate] = Field(..., min_items=2)
    bannerHash: Optional[str] = None
    settings: Optional[dict] = None


class ElectionResponse(BaseModel):
    id: int
    title: str
    description: Optional[str]
    election_type: ElectionType
    contract_address: Optional[str]
    start_time: datetime
    end_time: datetime
    status: ElectionStatus
    created_by: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

