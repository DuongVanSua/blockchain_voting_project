"""
Election Validation Service
Validates election constraints before interacting with smart contracts
"""
from datetime import datetime
from typing import Dict, Any, Optional, List
from sqlalchemy.orm import Session
from api.models.election import Election, ElectionStatus
from api.models.vote import Vote
from api.models.user import User


class ElectionValidationError(Exception):
    """Custom exception for election validation errors"""
    pass


class ElectionValidationService:
    """Service for validating election constraints"""
    
    @staticmethod
    def validate_election_timeline(
        start_time: datetime,
        end_time: datetime,
        current_time: Optional[datetime] = None
    ) -> Dict[str, Any]:
        """
        Validate election timeline constraints
        
        Returns:
            Dict with 'valid' (bool) and 'errors' (list)
        """
        errors = []
        
        if current_time is None:
            current_time = datetime.utcnow()
        
        # Ràng buộc: end_time > start_time
        if end_time <= start_time:
            errors.append("Thời gian kết thúc phải sau thời gian bắt đầu")
        
        # Ràng buộc: start_time > block.timestamp (current_time)
        if start_time <= current_time:
            errors.append("Thời gian bắt đầu phải trong tương lai")
        
        return {
            "valid": len(errors) == 0,
            "errors": errors
        }
    
    @staticmethod
    def validate_can_update_times(
        election: Election,
        current_time: Optional[datetime] = None
    ) -> Dict[str, Any]:
        """
        Validate if election times can be updated
        
        Ràng buộc: Chỉ có thể cập nhật thời gian khi election ở trạng thái CREATED
        """
        errors = []
        
        # Check if election is in CREATED state (UPCOMING in database)
        if election.status != ElectionStatus.UPCOMING:
            errors.append("Chỉ có thể cập nhật thời gian khi election ở trạng thái CREATED (UPCOMING)")
        
        return {
            "valid": len(errors) == 0,
            "errors": errors
        }
    
    @staticmethod
    def validate_candidate_addition(
        name: str,
        age: int,
        election: Election,
        current_time: Optional[datetime] = None
    ) -> Dict[str, Any]:
        """
        Validate candidate addition constraints
        
        Ràng buộc:
        - Chỉ thêm được khi election ở trạng thái CREATED
        - Tên không được rỗng
        - Tuổi tối thiểu: 18
        """
        errors = []
        
        # Check election state
        if election.status != ElectionStatus.UPCOMING:
            errors.append("Chỉ thêm được candidate khi election ở trạng thái CREATED")
        
        # Check name
        if not name or len(name.strip()) == 0:
            errors.append("Tên candidate không được rỗng")
        
        # Check age
        if age < 18:
            errors.append("Tuổi candidate tối thiểu: 18")
        
        return {
            "valid": len(errors) == 0,
            "errors": errors
        }
    
    @staticmethod
    def validate_can_start_election(
        election: Election,
        candidate_count: int,
        active_candidate_count: int,
        current_time: Optional[datetime] = None
    ) -> Dict[str, Any]:
        """
        Validate if election can be started
        
        Ràng buộc:
        - Đủ thời gian bắt đầu
        - Ít nhất 2 candidates active
        """
        errors = []
        
        if current_time is None:
            current_time = datetime.utcnow()
        
        # Check time
        if current_time < election.start_time:
            errors.append("Chưa đến thời gian bắt đầu election")
        
        # Check candidates
        if active_candidate_count < 2:
            errors.append("Cần ít nhất 2 candidates active để bắt đầu election")
        
        return {
            "valid": len(errors) == 0,
            "errors": errors
        }
    
    @staticmethod
    def validate_voting_period(
        election: Election,
        current_time: Optional[datetime] = None
    ) -> Dict[str, Any]:
        """
        Validate voting period constraints
        
        Ràng buộc:
        - Chỉ bỏ phiếu được khi election ở trạng thái ONGOING (LIVE)
        - Phải trong khoảng thời gian: start_time <= block.timestamp < end_time
        """
        errors = []
        
        if current_time is None:
            current_time = datetime.utcnow()
        
        # Check election state
        if election.status != ElectionStatus.LIVE:
            errors.append("Chỉ bỏ phiếu được khi election ở trạng thái ONGOING (LIVE)")
        
        # Check time range
        if current_time < election.start_time:
            errors.append("Election chưa bắt đầu")
        
        if current_time >= election.end_time:
            errors.append("Election đã kết thúc")
        
        return {
            "valid": len(errors) == 0,
            "errors": errors
        }
    
    @staticmethod
    def validate_voter_eligibility(
        voter: User,
        election: Election,
        has_voted: bool,
        candidate_id: Optional[int] = None,
        candidate_active: bool = True,
        vote_hash: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Validate voter eligibility for voting
        
        Ràng buộc:
        - Voter phải eligible: APPROVED_FLAG = true && BLOCKED_FLAG = false
        - Mỗi voter chỉ bỏ phiếu được một lần duy nhất
        - Election phải ở trạng thái ONGOING
        - Trong khung thời gian cho phép
        - Candidate ID hợp lệ và candidate phải active
        - Vote hash không được rỗng
        """
        errors = []
        
        # Check KYC status
        if voter.kyc_status != "APPROVED":
            errors.append("Voter phải được phê duyệt KYC (APPROVED)")
        
        # Check if already voted
        if has_voted:
            errors.append("Mỗi voter chỉ bỏ phiếu được một lần duy nhất")
        
        # Check election state and time
        period_validation = ElectionValidationService.validate_voting_period(election)
        if not period_validation["valid"]:
            errors.extend(period_validation["errors"])
        
        # Check candidate
        if candidate_id is not None:
            if not candidate_active:
                errors.append("Candidate phải active")
        
        # Check vote hash
        if not vote_hash or len(vote_hash.strip()) == 0:
            errors.append("Vote hash không được rỗng")
        
        return {
            "valid": len(errors) == 0,
            "errors": errors
        }
    
    @staticmethod
    def validate_token_requirement(
        require_token: bool,
        token_balance: int,
        voting_token_amount: int
    ) -> Dict[str, Any]:
        """
        Validate token requirement for voting
        
        Ràng buộc:
        - Nếu require_token = true: Voter phải có đủ số token yêu cầu
        """
        errors = []
        
        if require_token:
            if token_balance < voting_token_amount:
                errors.append(f"Không đủ voting token. Yêu cầu: {voting_token_amount}, Hiện có: {token_balance}")
        
        return {
            "valid": len(errors) == 0,
            "errors": errors
        }
    
    @staticmethod
    def validate_can_view_results(
        election: Election,
        allow_realtime_results: bool,
        current_time: Optional[datetime] = None
    ) -> Dict[str, Any]:
        """
        Validate if results can be viewed
        
        Ràng buộc:
        - Nếu allow_realtime_results = true: Xem được bất cứ lúc nào
        - Nếu allow_realtime_results = false: Chỉ xem được khi ENDED hoặc FINALIZED
        """
        errors = []
        
        if not allow_realtime_results:
            if election.status not in [ElectionStatus.CLOSED]:
                errors.append("Kết quả chỉ có thể xem khi election đã kết thúc (CLOSED)")
        
        return {
            "valid": len(errors) == 0,
            "errors": errors
        }
    
    @staticmethod
    def validate_can_finalize(
        election: Election
    ) -> Dict[str, Any]:
        """
        Validate if election can be finalized
        
        Ràng buộc:
        - Election phải ở trạng thái ENDED
        """
        errors = []
        
        if election.status != ElectionStatus.CLOSED:
            errors.append("Election phải ở trạng thái ENDED (CLOSED) để finalize")
        
        return {
            "valid": len(errors) == 0,
            "errors": errors
        }
    
    @staticmethod
    def validate_voter_registration(
        voter_address: str,
        voter_id: str,
        name: str,
        age: int,
        kyc_hash: str,
        min_voting_age: int = 18,
        db: Optional[Session] = None
    ) -> Dict[str, Any]:
        """
        Validate voter registration constraints
        
        Ràng buộc:
        - Một địa chỉ chỉ đăng ký được một lần
        - Voter ID (CMND/CCCD) phải unique
        - Tuổi tối thiểu: min_voting_age (mặc định 18)
        - Phải có KYC hash hợp lệ
        - Tên và voter ID không được rỗng
        """
        errors = []
        
        # Check name and voter_id
        if not name or len(name.strip()) == 0:
            errors.append("Tên voter không được rỗng")
        
        if not voter_id or len(voter_id.strip()) == 0:
            errors.append("Voter ID không được rỗng")
        
        # Check age
        if age < min_voting_age:
            errors.append(f"Tuổi tối thiểu: {min_voting_age}")
        
        # Check KYC hash
        if not kyc_hash or len(kyc_hash.strip()) == 0:
            errors.append("KYC hash không được rỗng")
        
        # Check if already registered (if db provided)
        if db:
            existing_user = db.query(User).filter(
                (User.wallet_address == voter_address) | (User.national_id == voter_id)
            ).first()
            
            if existing_user:
                if existing_user.wallet_address == voter_address:
                    errors.append("Địa chỉ này đã được đăng ký")
                if existing_user.national_id == voter_id:
                    errors.append("Voter ID này đã tồn tại")
        
        return {
            "valid": len(errors) == 0,
            "errors": errors
        }
    
    @staticmethod
    def check_auto_end_election(
        election: Election,
        current_time: Optional[datetime] = None
    ) -> bool:
        """
        Check if election should be auto-ended
        
        Ràng buộc: Election tự động kết thúc khi block.timestamp >= end_time
        """
        if current_time is None:
            current_time = datetime.utcnow()
        
        return (
            election.status == ElectionStatus.LIVE and
            current_time >= election.end_time
        )

