from datetime import datetime
from typing import Dict, Any, Optional, List
from sqlalchemy.orm import Session
from api.models.election import Election, ElectionStatus
from api.models.vote import Vote
from api.models.user import User


class ElectionValidationError(Exception):
    pass


class ElectionValidationService:

    @staticmethod
    def validate_election_timeline(
        start_time: datetime,
        end_time: datetime,
        current_time: Optional[datetime] = None
    ) -> Dict[str, Any]:

        errors = []

        if current_time is None:
            current_time = datetime.utcnow()

        if end_time <= start_time:
            errors.append("Thời gian kết thúc phải sau thời gian bắt đầu")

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

        errors = []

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

        errors = []

        if election.status != ElectionStatus.UPCOMING:
            errors.append("Chỉ thêm được candidate khi election ở trạng thái CREATED")

        if not name or len(name.strip()) == 0:
            errors.append("Tên candidate không được rỗng")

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

        errors = []

        if current_time is None:
            current_time = datetime.utcnow()

        if current_time < election.start_time:
            errors.append("Chưa đến thời gian bắt đầu election")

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

        errors = []

        if current_time is None:
            current_time = datetime.utcnow()

        if election.status != ElectionStatus.LIVE:
            errors.append("Chỉ bỏ phiếu được khi election ở trạng thái ONGOING (LIVE)")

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

        errors = []

        if voter.kyc_status != "APPROVED":
            errors.append("Voter phải được phê duyệt KYC (APPROVED)")

        if has_voted:
            errors.append("Mỗi voter chỉ bỏ phiếu được một lần duy nhất")

        period_validation = ElectionValidationService.validate_voting_period(election)
        if not period_validation["valid"]:
            errors.extend(period_validation["errors"])

        if candidate_id is not None:
            if not candidate_active:
                errors.append("Candidate phải active")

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

        errors = []

        if not name or len(name.strip()) == 0:
            errors.append("Tên voter không được rỗng")

        if not voter_id or len(voter_id.strip()) == 0:
            errors.append("Voter ID không được rỗng")

        if age < min_voting_age:
            errors.append(f"Tuổi tối thiểu: {min_voting_age}")

        if not kyc_hash or len(kyc_hash.strip()) == 0:
            errors.append("KYC hash không được rỗng")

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

        if current_time is None:
            current_time = datetime.utcnow()

        return (
            election.status == ElectionStatus.LIVE and
            current_time >= election.end_time
        )

