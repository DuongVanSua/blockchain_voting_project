# @version ^0.4.3
"""
@title Voter Registry
@author Blockchain Voting System
@notice Manages voter registration and verification
@dev Handles KYC, voter approval, and voter status management
"""

# Status Bit Flags
REGISTERED_FLAG: constant(uint256) = 1
VERIFIED_FLAG: constant(uint256) = 2
APPROVED_FLAG: constant(uint256) = 4
BLOCKED_FLAG: constant(uint256) = 8

# Structs
struct Voter:
    voter_address: address
    voter_id: String[64]
    name: String[100]
    age: uint256
    status: uint256
    registration_time: uint256
    approval_time: uint256
    kyc_hash: bytes32

# Events
event VoterRegistered:
    voter_address: indexed(address)
    voter_id: indexed(String[64])
    timestamp: uint256

event VoterApproved:
    voter_address: indexed(address)
    approver: indexed(address)
    timestamp: uint256

event VoterRejected:
    voter_address: indexed(address)
    rejector: indexed(address)
    reason: String[256]
    timestamp: uint256

event VoterBlocked:
    voter_address: indexed(address)
    blocker: indexed(address)
    reason: String[256]
    timestamp: uint256

event VoterUnblocked:
    voter_address: indexed(address)
    unblocker: indexed(address)
    timestamp: uint256

event ChairpersonAdded:
    chairperson: indexed(address)
    added_by: indexed(address)
    timestamp: uint256

event ChairpersonRemoved:
    chairperson: indexed(address)
    removed_by: indexed(address)
    timestamp: uint256

event OwnershipTransferred:
    previous_owner: indexed(address)
    new_owner: indexed(address)
    timestamp: uint256

event MinVotingAgeUpdated:
    old_age: uint256
    new_age: uint256
    updated_by: indexed(address)
    timestamp: uint256

# State Variables
owner: public(address)
chairpersons: public(HashMap[address, bool])

voters: public(HashMap[address, Voter])
voter_by_id: public(HashMap[String[64], address])
voter_addresses: public(DynArray[address, 1000000])

total_voters: public(uint256)
total_approved_voters: public(uint256)
total_blocked_voters: public(uint256)

min_voting_age: public(uint256)


@internal
@view
def _has_flag(status: uint256, flag: uint256) -> bool:
    return status % (flag * 2) >= flag


@internal
def _add_flag(status: uint256, flag: uint256) -> uint256:
    if not self._has_flag(status, flag):
        return status + flag
    return status


@internal
def _remove_flag(status: uint256, flag: uint256) -> uint256:
    if self._has_flag(status, flag):
        return status - flag
    return status

@deploy
def __init__(_min_voting_age: uint256):
    """
    @notice Initialize the Voter Registry
    @param _min_voting_age Minimum age required to vote
    """
    assert _min_voting_age > 0, "Minimum voting age must be greater than 0"
    
    self.owner = msg.sender
    self.chairpersons[msg.sender] = True
    self.min_voting_age = _min_voting_age
    self.total_voters = 0
    self.total_approved_voters = 0
    self.total_blocked_voters = 0

@external
def addChairperson(_chairperson: address):
    """
    @notice Add a new chairperson
    @param _chairperson Address to grant chairperson rights
    """
    assert msg.sender == self.owner, "Only owner can add chairpersons"
    assert _chairperson != empty(address), "Invalid chairperson address"
    assert not self.chairpersons[_chairperson], "Already a chairperson"
    
    self.chairpersons[_chairperson] = True
    log ChairpersonAdded(
        chairperson=_chairperson,
        added_by=msg.sender,
        timestamp=block.timestamp
    )

@external
def removeChairperson(_chairperson: address):
    """
    @notice Remove a chairperson
    @param _chairperson Address to revoke chairperson rights
    """
    assert msg.sender == self.owner, "Only owner can remove chairpersons"
    assert _chairperson != self.owner, "Cannot remove owner"
    assert self.chairpersons[_chairperson], "Not a chairperson"
    
    self.chairpersons[_chairperson] = False
    log ChairpersonRemoved(
        chairperson=_chairperson,
        removed_by=msg.sender,
        timestamp=block.timestamp
    )

@external
def registerVoter(
    _voter_id: String[64],
    _name: String[100],
    _age: uint256,
    _kyc_hash: bytes32
):
    """
    @notice Register a new voter
    @param _voter_id Unique voter ID (National ID)
    @param _name Voter's full name
    @param _age Voter's age
    @param _kyc_hash Hash of KYC documents
    """
    assert self.voters[msg.sender].voter_address == empty(address), "Voter already registered"
    assert self.voter_by_id[_voter_id] == empty(address), "Voter ID already exists"
    assert _age >= self.min_voting_age, "Below minimum voting age"
    assert len(_voter_id) > 0, "Voter ID cannot be empty"
    assert len(_name) > 0, "Name cannot be empty"
    assert _kyc_hash != empty(bytes32), "KYC hash cannot be empty"
    
    new_voter: Voter = Voter(
        voter_address=msg.sender,
        voter_id=_voter_id,
        name=_name,
        age=_age,
        status=REGISTERED_FLAG,
        registration_time=block.timestamp,
        approval_time=0,
        kyc_hash=_kyc_hash
    )
    
    self.voters[msg.sender] = new_voter
    self.voter_by_id[_voter_id] = msg.sender
    self.voter_addresses.append(msg.sender)
    self.total_voters += 1
    
    log VoterRegistered(
        voter_address=msg.sender,
        voter_id=_voter_id,
        timestamp=block.timestamp
    )

@external
def approveVoter(_voter_address: address):
    """
    @notice Approve a registered voter
    @param _voter_address Address of the voter to approve
    """
    assert self.chairpersons[msg.sender], "Only chairpersons can approve voters"
    assert self.voters[_voter_address].voter_address != empty(address), "Voter not registered"
    status: uint256 = self.voters[_voter_address].status
    assert not self._has_flag(status, APPROVED_FLAG), "Voter already approved"
    assert not self._has_flag(status, BLOCKED_FLAG), "Cannot approve blocked voter"
    
    updated_status: uint256 = self._add_flag(status, VERIFIED_FLAG)
    updated_status = self._add_flag(updated_status, APPROVED_FLAG)
    self.voters[_voter_address].status = updated_status
    self.voters[_voter_address].approval_time = block.timestamp
    self.total_approved_voters += 1
    
    log VoterApproved(
        voter_address=_voter_address,
        approver=msg.sender,
        timestamp=block.timestamp
    )

@external
def rejectVoter(_voter_address: address, _reason: String[256]):
    """
    @notice Reject a voter registration
    @param _voter_address Address of the voter to reject
    @param _reason Reason for rejection
    """
    assert self.chairpersons[msg.sender], "Only chairpersons can reject voters"
    assert self.voters[_voter_address].voter_address != empty(address), "Voter not registered"
    status: uint256 = self.voters[_voter_address].status
    assert not self._has_flag(status, APPROVED_FLAG), "Cannot reject approved voter"
    
    log VoterRejected(
        voter_address=_voter_address,
        rejector=msg.sender,
        reason=_reason,
        timestamp=block.timestamp
    )

@external
def blockVoter(_voter_address: address, _reason: String[256]):
    """
    @notice Block a voter
    @param _voter_address Address of the voter to block
    @param _reason Reason for blocking
    """
    assert self.chairpersons[msg.sender], "Only chairpersons can block voters"
    assert self.voters[_voter_address].voter_address != empty(address), "Voter not registered"
    status: uint256 = self.voters[_voter_address].status
    assert not self._has_flag(status, BLOCKED_FLAG), "Voter already blocked"
    
    was_approved: bool = self._has_flag(status, APPROVED_FLAG)
    
    self.voters[_voter_address].status = self._add_flag(status, BLOCKED_FLAG)
    
    if was_approved:
        self.total_approved_voters -= 1
    
    self.total_blocked_voters += 1
    
    log VoterBlocked(
        voter_address=_voter_address,
        blocker=msg.sender,
        reason=_reason,
        timestamp=block.timestamp
    )

@external
def unblockVoter(_voter_address: address):
    """
    @notice Unblock a voter
    @param _voter_address Address of the voter to unblock
    """
    assert self.chairpersons[msg.sender], "Only chairpersons can unblock voters"
    assert self.voters[_voter_address].voter_address != empty(address), "Voter not registered"
    status: uint256 = self.voters[_voter_address].status
    assert self._has_flag(status, BLOCKED_FLAG), "Voter not blocked"
    
    self.voters[_voter_address].status = self._remove_flag(status, BLOCKED_FLAG)
    
    if self._has_flag(self.voters[_voter_address].status, APPROVED_FLAG):
        self.total_approved_voters += 1
    
    self.total_blocked_voters -= 1
    
    log VoterUnblocked(
        voter_address=_voter_address,
        unblocker=msg.sender,
        timestamp=block.timestamp
    )

@view
@external
def isVoterEligible(_voter_address: address) -> bool:
    """
    @notice Check if a voter is eligible to vote
    @param _voter_address Address of the voter
    @return True if eligible, False otherwise
    """
    voter: Voter = self.voters[_voter_address]
    return (
        voter.voter_address != empty(address) and
        self._has_flag(voter.status, APPROVED_FLAG) and
        not self._has_flag(voter.status, BLOCKED_FLAG)
    )

@view
@external
def getVoterInfo(_voter_address: address) -> Voter:
    """
    @notice Get voter information
    @param _voter_address Address of the voter
    @return Voter struct
    """
    assert self.voters[_voter_address].voter_address != empty(address), "Voter not found"
    return self.voters[_voter_address]

@view
@external
def getVoterByID(_voter_id: String[64]) -> Voter:
    """
    @notice Get voter by ID
    @param _voter_id Voter ID
    @return Voter struct
    """
    voter_address: address = self.voter_by_id[_voter_id]
    assert voter_address != empty(address), "Voter ID not found"
    return self.voters[voter_address]

@view
@external
def getAllVoters() -> DynArray[address, 1000000]:
    """
    @notice Get all registered voter addresses
    @return Array of voter addresses
    """
    return self.voter_addresses

@view
@external
def isChairperson(_address: address) -> bool:
    """
    @notice Check if an address is a chairperson
    @param _address Address to check
    @return True if chairperson, False otherwise
    """
    return self.chairpersons[_address]

@external
def updateMinVotingAge(_new_age: uint256):
    """
    @notice Update minimum voting age
    @param _new_age New minimum age
    """
    assert msg.sender == self.owner, "Only owner can update minimum age"
    assert _new_age > 0, "Age must be greater than 0"
    
    old_age: uint256 = self.min_voting_age
    self.min_voting_age = _new_age
    
    log MinVotingAgeUpdated(
        old_age=old_age,
        new_age=_new_age,
        updated_by=msg.sender,
        timestamp=block.timestamp
    )

@external
def transferOwnership(_new_owner: address):
    """
    @notice Transfer contract ownership
    @param _new_owner New owner address
    """
    assert msg.sender == self.owner, "Only owner can transfer ownership"
    assert _new_owner != empty(address), "Invalid new owner address"
    
    old_owner: address = self.owner
    self.owner = _new_owner
    self.chairpersons[_new_owner] = True
    
    log OwnershipTransferred(
        previous_owner=old_owner,
        new_owner=_new_owner,
        timestamp=block.timestamp
    )