# @version ^0.4.3

interface Election:
    def election_id() -> uint256: view
    def title() -> String[200]: view
    def state() -> uint256: view
    def chairperson() -> address: view
    def total_votes() -> uint256: view
    def getElectionInfo() -> (uint256, String[200], String[1000], String[50], uint256, uint256, uint256, uint256, uint256): view
    def transferChairperson(_new_chairperson: address): nonpayable

struct ElectionInfo:
    election_address: address
    election_id: uint256
    title: String[200]
    creator: address
    creation_time: uint256
    is_active: bool

event ElectionCreated:
    election_id: indexed(uint256)
    election_address: indexed(address)
    title: String[200]
    creator: indexed(address)
    timestamp: uint256

event ElectionDeactivated:
    election_id: indexed(uint256)
    election_address: indexed(address)
    deactivated_by: indexed(address)
    timestamp: uint256

event OwnershipTransferred:
    previous_owner: indexed(address)
    new_owner: indexed(address)
    timestamp: uint256

event VoterRegistryUpdated:
    old_registry: indexed(address)
    new_registry: indexed(address)
    updated_by: indexed(address)
    timestamp: uint256

event VotingTokenUpdated:
    old_token: indexed(address)
    new_token: indexed(address)
    updated_by: indexed(address)
    timestamp: uint256

owner: public(address)
voter_registry: public(address)
voting_token: public(address)

elections: public(HashMap[uint256, ElectionInfo])
election_addresses: public(DynArray[address, 10000])
total_elections: public(uint256)

is_election: public(HashMap[address, bool])

election_blueprint: public(address)

@deploy
def __init__(_voter_registry: address, _voting_token: address):
    assert _voter_registry != empty(address), "Invalid voter registry"
    assert _voting_token != empty(address), "Invalid voting token"
    
    self.owner = msg.sender
    self.voter_registry = _voter_registry
    self.voting_token = _voting_token
    self.total_elections = 0
    self.election_blueprint = empty(address)

@external
def setElectionBlueprint(_blueprint: address):
    assert msg.sender == self.owner, "Only owner can set blueprint"
    assert _blueprint != empty(address), "Invalid blueprint address"
    self.election_blueprint = _blueprint

@external
def createElection(
    _title: String[200],
    _description: String[1000],
    _election_type: String[50],
    _start_time: uint256,
    _end_time: uint256,
    _allow_realtime_results: bool
) -> address:
    assert msg.sender == self.owner, "Only owner can create elections"
    assert _end_time > _start_time, "End time must be after start time"
    assert _start_time > block.timestamp, "Start time must be in future"
    assert len(_title) > 0, "Title cannot be empty"
    assert self.election_blueprint != empty(address), "Election blueprint not set"
    
    election_id: uint256 = self.total_elections + 1

    init_calldata: Bytes[4096] = abi_encode(
        election_id,
        _title,
        _description,
        _election_type,
        self.voter_registry,
        self.voting_token,
        _start_time,
        _end_time,
        _allow_realtime_results,
        method_id=method_id("__init__")
    )

    election_address: address = create_from_blueprint(
        self.election_blueprint,
        init_calldata,
        value=0
    )

    extcall Election(election_address).transferChairperson(msg.sender)
    
    election_info: ElectionInfo = ElectionInfo(
        election_address=election_address,
        election_id=election_id,
        title=_title,
        creator=msg.sender,
        creation_time=block.timestamp,
        is_active=True
    )
    
    self.elections[election_id] = election_info
    self.election_addresses.append(election_address)
    self.is_election[election_address] = True
    self.total_elections += 1
    
    log ElectionCreated(
        election_id=election_id,
        election_address=election_address,
        title=_title,
        creator=msg.sender,
        timestamp=block.timestamp
    )
    
    return election_address

@external
def deactivateElection(_election_id: uint256):
    assert msg.sender == self.owner, "Only owner can deactivate elections"
    assert _election_id > 0 and _election_id <= self.total_elections, "Invalid election ID"
    assert self.elections[_election_id].is_active, "Election already inactive"
    
    self.elections[_election_id].is_active = False
    election_address: address = self.elections[_election_id].election_address
    
    log ElectionDeactivated(
        election_id=_election_id,
        election_address=election_address,
        deactivated_by=msg.sender,
        timestamp=block.timestamp
    )

@view
@external
def getElection(_election_id: uint256) -> ElectionInfo:
    assert _election_id > 0 and _election_id <= self.total_elections, "Invalid election ID"
    return self.elections[_election_id]

@view
@external
def getAllElections() -> DynArray[ElectionInfo, 10000]:
    result: DynArray[ElectionInfo, 10000] = []
    for i: uint256 in range(1, self.total_elections + 1, bound=10000):
        result.append(self.elections[i])
    return result

@view
@external
def getActiveElections() -> DynArray[ElectionInfo, 10000]:
    result: DynArray[ElectionInfo, 10000] = []
    for i: uint256 in range(1, self.total_elections + 1, bound=10000):
        if self.elections[i].is_active:
            result.append(self.elections[i])
    return result

@view
@external
def getElectionsByCreator(_creator: address) -> DynArray[ElectionInfo, 10000]:
    result: DynArray[ElectionInfo, 10000] = []
    for i: uint256 in range(1, self.total_elections + 1, bound=10000):
        if self.elections[i].creator == _creator:
            result.append(self.elections[i])
    return result

@view
@external
def isElectionContract(_address: address) -> bool:
    return self.is_election[_address]

@external
def updateVoterRegistry(_new_registry: address):
    assert msg.sender == self.owner, "Only owner can update"
    assert _new_registry != empty(address), "Invalid address"
    
    old_registry: address = self.voter_registry
    self.voter_registry = _new_registry
    
    log VoterRegistryUpdated(
        old_registry=old_registry,
        new_registry=_new_registry,
        updated_by=msg.sender,
        timestamp=block.timestamp
    )

@external
def updateVotingToken(_new_token: address):
    assert msg.sender == self.owner, "Only owner can update"
    assert _new_token != empty(address), "Invalid address"
    
    old_token: address = self.voting_token
    self.voting_token = _new_token
    
    log VotingTokenUpdated(
        old_token=old_token,
        new_token=_new_token,
        updated_by=msg.sender,
        timestamp=block.timestamp
    )

@external
def transferOwnership(_new_owner: address):
    assert msg.sender == self.owner, "Only owner can transfer"
    assert _new_owner != empty(address), "Invalid address"
    
    old_owner: address = self.owner
    self.owner = _new_owner
    
    log OwnershipTransferred(
        previous_owner=old_owner,
        new_owner=_new_owner,
        timestamp=block.timestamp
    )