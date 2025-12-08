from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class ActiveElectionInfo(BaseModel):
    """Information about an active election"""
    id: int
    title: str
    start_time: datetime
    end_time: datetime
    status: str
    
    class Config:
        from_attributes = True


class DashboardStatistics(BaseModel):
    """Dashboard statistics response"""
    total_users: int
    approved_kyc: int
    pending_kyc: int
    rejected_kyc: int
    total_elections: int
    active_elections: int
    completed_elections: int
    voters_count: int
    admins_count: int
    auditors_count: int
    active_elections_list: Optional[List[ActiveElectionInfo]] = None
    
    class Config:
        from_attributes = True

