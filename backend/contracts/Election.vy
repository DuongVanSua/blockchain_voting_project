# @version ^0.4.3
"""
@title Election Contract
@author Blockchain Voting System
@notice Manages a single election with candidates and voting
@dev Implements secure voting with privacy features
"""

# Interfaces
interface VoterRegistry:
    def isVoterEligible(_voter: address) -> bool: view

interface VotingToken:
    def balanceOf(_owner: address) -> uint256: view
    def mint(_to: address, _amount: uint256): nonpayable
    def burn(_from: address, _amount: uint256): nonpayable

# Enums
enum ElectionState:
    CREATED
    ONGOING
    PAUSED
    ENDED
    FINALIZED

# Structs
struct Candidate:
    candidate_id: uint256
    name: String[100]
    party: String[100]
    age: uint256
    manifesto: String[500]
    image_hash: bytes32
    vote_count: uint256
    is_active: bool

struct Vote:
    voter: address
    candidate_id: uint256
    timestamp: uint256
    vote_hash: bytes32
    is_valid: bool

# Events
event ElectionCreated:
    election_id: indexed(uint256)
    title: String[200]
    creator: indexed(address)
    timestamp: uint256

event ElectionStarted:
    election_id: indexed(uint256)
    start_time: uint256

event ElectionPaused:
    election_id: indexed(uint256)
    paused_by: indexed(address)
    timestamp: uint256

event ElectionResumed:
    election_id: indexed(uint256)
    resumed_by: indexed(address)
    timestamp: uint256

event ElectionEnded:
    election_id: indexed(uint256)
    end_time: uint256

event ElectionFinalized:
    election_id: indexed(uint256)
    winner_id: uint256
    total_votes: uint256
    timestamp: uint256

event CandidateAdded:
    candidate_id: indexed(uint256)
    name: String[100]
    party: String[100]
    added_by: indexed(address)

event CandidateRemoved:
    candidate_id: indexed(uint256)
    name: String[100]
    removed_by: indexed(address)

event VoteCast:
    voter: indexed(address)
    candidate_id: indexed(uint256)
    timestamp: uint256
    vote_hash: bytes32

event VoteVerified:
    voter: indexed(address)
    vote_hash: bytes32
    is_valid: bool

event ChairpersonTransferred:
    previous_chairperson: indexed(address)
    new_chairperson: indexed(address)
    timestamp: uint256

event TokenRequirementUpdated:
    require_token: bool
    token_amount: uint256
    updated_by: indexed(address)
    timestamp: uint256

# State Variables
election_id: public(uint256)
title: public(String[200])
description: public(String[1000])
election_type: public(String[50])

chairperson: public(address)
voter_registry: public(immutable(address))
voting_token: public(immutable(address))

start_time: public(uint256)
end_time: public(uint256)
state: public(ElectionState)

candidates: public(HashMap[uint256, Candidate])
candidate_ids: public(DynArray[uint256, 1000])
total_candidates: public(uint256)

votes: public(HashMap[address, Vote])
has_voted: public(HashMap[address, bool])
total_votes: public(uint256)

winner_id: public(uint256)
winner_vote_count: public(uint256)

allow_realtime_results: public(bool)
require_token: public(bool)
voting_token_amount: public(uint256)

@deploy
def __init__(
    _election_id: uint256,
    _title: String[200],
    _description: String[1000],
    _election_type: String[50],
    _voter_registry: address,
    _voting_token: address,
    _start_time: uint256,
    _end_time: uint256,
    _allow_realtime_results: bool
):
    """
    @notice Initialize a new election
    @param _election_id Unique election identifier
    @param _title Election title
    @param _description Election description
    @param _election_type Type of election
    @param _voter_registry Address of voter registry contract
    @param _voting_token Address of voting token contract
    @param _start_time Election start timestamp
    @param _end_time Election end timestamp
    @param _allow_realtime_results Allow public to see realtime results
    """
    assert _end_time > _start_time, "End time must be after start time"
    assert _start_time > block.timestamp, "Start time must be in the future"
    assert _voter_registry != empty(address), "Invalid voter registry address"
    assert _voting_token != empty(address), "Invalid voting token address"
    assert len(_title) > 0, "Title cannot be empty"
    
    self.election_id = _election_id
    self.title = _title
    self.description = _description
    self.election_type = _election_type
    self.chairperson = msg.sender
    
    voter_registry = _voter_registry
    voting_token = _voting_token
    
    self.start_time = _start_time
    self.end_time = _end_time
    self.state = ElectionState.CREATED
    self.total_candidates = 0
    self.total_votes = 0
    self.allow_realtime_results = _allow_realtime_results
    self.require_token = True
    self.voting_token_amount = 1000000000000000000  # 1 token (18 decimals)
    self.winner_id = 0
    self.winner_vote_count = 0
    
    # Sửa: Dùng kwargs thay vì positional arguments
    log ElectionCreated(
        election_id=_election_id,
        title=_title,
        creator=msg.sender,
        timestamp=block.timestamp
    )

@external
def addCandidate(
    _name: String[100],
    _party: String[100],
    _age: uint256,
    _manifesto: String[500],
    _image_hash: bytes32
):
    """
    @notice Add a new candidate to the election
    @param _name Candidate name
    @param _party Political party
    @param _age Candidate age
    @param _manifesto Candidate manifesto
    @param _image_hash Hash of candidate image
    """
    assert msg.sender == self.chairperson, "Only chairperson can add candidates"
    assert self.state == ElectionState.CREATED, "Can only add candidates before election starts"
    assert len(_name) > 0, "Candidate name cannot be empty"
    assert _age >= 18, "Candidate must be at least 18 years old"
    
    candidate_id: uint256 = self.total_candidates + 1
    
    new_candidate: Candidate = Candidate(
        candidate_id=candidate_id,
        name=_name,
        party=_party,
        age=_age,
        manifesto=_manifesto,
        image_hash=_image_hash,
        vote_count=0,
        is_active=True
    )
    
    self.candidates[candidate_id] = new_candidate
    self.candidate_ids.append(candidate_id)
    self.total_candidates += 1
    
    # Sửa: Dùng kwargs
    log CandidateAdded(
        candidate_id=candidate_id,
        name=_name,
        party=_party,
        added_by=msg.sender
    )

@external
def removeCandidate(_candidate_id: uint256):
    """
    @notice Remove a candidate from the election
    @param _candidate_id ID of candidate to remove
    """
    assert msg.sender == self.chairperson, "Only chairperson can remove candidates"
    assert self.state == ElectionState.CREATED, "Can only remove candidates before election starts"
    assert _candidate_id > 0 and _candidate_id <= self.total_candidates, "Invalid candidate ID"
    assert self.candidates[_candidate_id].is_active, "Candidate already removed"
    
    self.candidates[_candidate_id].is_active = False
    
    # Sửa: Dùng kwargs
    log CandidateRemoved(
        candidate_id=_candidate_id,
        name=self.candidates[_candidate_id].name,
        removed_by=msg.sender
    )

@external
def startElection():
    """
    @notice Start the election
    """
    assert msg.sender == self.chairperson, "Only chairperson can start election"
    assert self.state == ElectionState.CREATED, "Election already started"
    assert block.timestamp >= self.start_time, "Cannot start before scheduled time"
    assert self.total_candidates >= 2, "Need at least 2 candidates"
    
    # Count active candidates
    active_count: uint256 = 0
    for i: uint256 in range(1, self.total_candidates + 1, bound=1000):
        if self.candidates[i].is_active:
            active_count += 1
    
    assert active_count >= 2, "Need at least 2 active candidates"
    
    self.state = ElectionState.ONGOING
    
    # Sửa: Dùng kwargs
    log ElectionStarted(
        election_id=self.election_id,
        start_time=block.timestamp
    )

@external
def pauseElection():
    """
    @notice Pause the election
    """
    assert msg.sender == self.chairperson, "Only chairperson can pause election"
    assert self.state == ElectionState.ONGOING, "Election not ongoing"
    
    self.state = ElectionState.PAUSED
    
    # Sửa: Dùng kwargs
    log ElectionPaused(
        election_id=self.election_id,
        paused_by=msg.sender,
        timestamp=block.timestamp
    )

@external
def resumeElection():
    """
    @notice Resume the paused election
    """
    assert msg.sender == self.chairperson, "Only chairperson can resume election"
    assert self.state == ElectionState.PAUSED, "Election not paused"
    assert block.timestamp < self.end_time, "Election time has ended"
    
    self.state = ElectionState.ONGOING
    
    # Sửa: Dùng kwargs
    log ElectionResumed(
        election_id=self.election_id,
        resumed_by=msg.sender,
        timestamp=block.timestamp
    )

@external
def endElection():
    """
    @notice End the election
    """
    assert msg.sender == self.chairperson or block.timestamp >= self.end_time, "Cannot end election yet"
    assert self.state == ElectionState.ONGOING or self.state == ElectionState.PAUSED, "Election not active"
    
    self.state = ElectionState.ENDED
    
    # Sửa: Dùng kwargs
    log ElectionEnded(
        election_id=self.election_id,
        end_time=block.timestamp
    )

@external
def vote(_candidate_id: uint256, _vote_hash: bytes32):
    """
    @notice Cast a vote for a candidate
    @param _candidate_id ID of the candidate to vote for
    @param _vote_hash Encrypted vote hash for privacy
    """
    assert self.state == ElectionState.ONGOING, "Election not ongoing"
    assert block.timestamp >= self.start_time, "Election not started"
    assert block.timestamp < self.end_time, "Election ended"
    assert not self.has_voted[msg.sender], "Already voted"
    assert _candidate_id > 0 and _candidate_id <= self.total_candidates, "Invalid candidate ID"
    assert self.candidates[_candidate_id].is_active, "Candidate not active"
    assert _vote_hash != empty(bytes32), "Vote hash cannot be empty"
    
    # Check voter eligibility
    is_eligible: bool = staticcall VoterRegistry(voter_registry).isVoterEligible(msg.sender)
    assert is_eligible, "Voter not eligible"
    
    # Check voting token balance if required
    if self.require_token:
        token_balance: uint256 = staticcall VotingToken(voting_token).balanceOf(msg.sender)
        assert token_balance >= self.voting_token_amount, "Insufficient voting tokens"
        
        # Burn the voting token
        extcall VotingToken(voting_token).burn(msg.sender, self.voting_token_amount)
    
    # Record the vote
    new_vote: Vote = Vote(
        voter=msg.sender,
        candidate_id=_candidate_id,
        timestamp=block.timestamp,
        vote_hash=_vote_hash,
        is_valid=True
    )
    
    self.votes[msg.sender] = new_vote
    self.has_voted[msg.sender] = True
    self.candidates[_candidate_id].vote_count += 1
    self.total_votes += 1
    
    # Sửa: Dùng kwargs
    log VoteCast(
        voter=msg.sender,
        candidate_id=_candidate_id,
        timestamp=block.timestamp,
        vote_hash=_vote_hash
    )

@external
def finalizeElection():
    """
    @notice Finalize the election and determine winner
    """
    assert msg.sender == self.chairperson, "Only chairperson can finalize"
    assert self.state == ElectionState.ENDED, "Election must be ended first"
    
    # Find the winner
    max_votes: uint256 = 0
    winner: uint256 = 0
    
    for candidate_id: uint256 in self.candidate_ids:
        if self.candidates[candidate_id].is_active:
            if self.candidates[candidate_id].vote_count > max_votes:
                max_votes = self.candidates[candidate_id].vote_count
                winner = candidate_id
    
    self.winner_id = winner
    self.winner_vote_count = max_votes
    self.state = ElectionState.FINALIZED
    
    # Sửa: Dùng kwargs
    log ElectionFinalized(
        election_id=self.election_id,
        winner_id=winner,
        total_votes=self.total_votes,
        timestamp=block.timestamp
    )

@view
@external
def getCandidate(_candidate_id: uint256) -> Candidate:
    """
    @notice Get candidate information
    @param _candidate_id Candidate ID
    @return Candidate struct
    """
    assert _candidate_id > 0 and _candidate_id <= self.total_candidates, "Invalid candidate ID"
    return self.candidates[_candidate_id]

@view
@external
def getAllCandidates() -> DynArray[Candidate, 1000]:
    """
    @notice Get all candidates
    @return Array of candidates
    """
    result: DynArray[Candidate, 1000] = []
    for candidate_id: uint256 in self.candidate_ids:
        if self.candidates[candidate_id].is_active:
            result.append(self.candidates[candidate_id])
    return result

@view
@external
def getResults() -> DynArray[Candidate, 1000]:
    """
    @notice Get election results
    @return Array of candidates with vote counts
    """
    if not self.allow_realtime_results:
        assert self.state == ElectionState.ENDED or self.state == ElectionState.FINALIZED, "Results not available yet"
    
    result: DynArray[Candidate, 1000] = []
    for candidate_id: uint256 in self.candidate_ids:
        if self.candidates[candidate_id].is_active:
            result.append(self.candidates[candidate_id])
    return result

@view
@external
def getWinner() -> Candidate:
    """
    @notice Get the winning candidate
    @return Winner candidate struct
    """
    assert self.state == ElectionState.FINALIZED, "Election not finalized"
    assert self.winner_id > 0, "No winner determined"
    return self.candidates[self.winner_id]

@view
@external
def hasVoterVoted(_voter: address) -> bool:
    """
    @notice Check if a voter has voted
    @param _voter Voter address
    @return True if voted, False otherwise
    """
    return self.has_voted[_voter]

@view
@external
def getVoteReceipt(_voter: address) -> Vote:
    """
    @notice Get vote receipt for a voter
    @param _voter Voter address
    @return Vote struct
    """
    assert self.has_voted[_voter], "Voter has not voted"
    return self.votes[_voter]

@view
@external
def verifyVote(_voter: address, _vote_hash: bytes32) -> bool:
    """
    @notice Verify a vote using its hash
    @param _voter Voter address
    @param _vote_hash Vote hash to verify
    @return True if valid, False otherwise
    """
    assert self.has_voted[_voter], "Voter has not voted"
    vote: Vote = self.votes[_voter]
    is_valid: bool = vote.vote_hash == _vote_hash and vote.is_valid
    
    # Sửa: Xóa log từ view function (không được phép emit event từ view)
    # log VoteVerified(_voter, _vote_hash, is_valid)
    
    return is_valid

@view
@external
def getElectionInfo() -> (uint256, String[200], String[1000], String[50], uint256, uint256, ElectionState, uint256, uint256):
    """
    @notice Get comprehensive election information
    @return Tuple containing election details
    """
    return (
        self.election_id,
        self.title,
        self.description,
        self.election_type,
        self.start_time,
        self.end_time,
        self.state,
        self.total_candidates,
        self.total_votes
    )

@external
def updateElectionTimes(_start_time: uint256, _end_time: uint256):
    """
    @notice Update election times (only before it starts)
    @param _start_time New start time
    @param _end_time New end time
    """
    assert msg.sender == self.chairperson, "Only chairperson can update times"
    assert self.state == ElectionState.CREATED, "Can only update before election starts"
    assert _end_time > _start_time, "End time must be after start time"
    assert _start_time > block.timestamp, "Start time must be in future"
    
    self.start_time = _start_time
    self.end_time = _end_time

@external
def configureTokenRequirement(_require_token: bool, _token_amount: uint256):
    """
    @notice Configure voting token requirement
    @param _require_token Whether voting requires locking tokens
    @param _token_amount Amount of tokens to burn per vote
    """
    assert msg.sender == self.chairperson, "Only chairperson can configure tokens"
    assert self.state == ElectionState.CREATED, "Can only configure before start"
    if _require_token:
        assert _token_amount > 0, "Token amount must be greater than 0"
    
    self.require_token = _require_token
    self.voting_token_amount = _token_amount
    
    log TokenRequirementUpdated(
        require_token=_require_token,
        token_amount=_token_amount,
        updated_by=msg.sender,
        timestamp=block.timestamp
    )

@external
def transferChairperson(_new_chairperson: address):
    """
    @notice Transfer chairperson role
    @param _new_chairperson New chairperson address
    """
    assert msg.sender == self.chairperson, "Only chairperson can transfer role"
    assert _new_chairperson != empty(address), "Invalid address"
    
    old_chairperson: address = self.chairperson
    self.chairperson = _new_chairperson
    
    # Sửa: Dùng kwargs
    log ChairpersonTransferred(
        previous_chairperson=old_chairperson,
        new_chairperson=_new_chairperson,
        timestamp=block.timestamp
    )