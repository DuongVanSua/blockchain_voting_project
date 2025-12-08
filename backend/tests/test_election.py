import pytest
from web3.exceptions import ContractLogicError
import time

def test_election_deployment(election_contract, owner):
    assert election_contract.functions.election_id().call() == 1
    assert election_contract.functions.title().call() == "Test Election 2025"
    assert election_contract.functions.chairperson().call() == owner
    assert election_contract.functions.total_candidates().call() == 0
    assert election_contract.functions.total_votes().call() == 0

def test_add_candidate(w3, election_contract, owner):
    tx_hash = election_contract.functions.addCandidate(
        "John Doe",
        "Democratic Party",
        45,
        "Making the world a better place",
        w3.keccak(text="john_doe_image")
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    total_candidates = election_contract.functions.total_candidates().call()
    assert total_candidates == 1
    
    candidate = election_contract.functions.getCandidate(1).call()
    assert candidate[0] == 1
    assert candidate[1] == "John Doe"
    assert candidate[2] == "Democratic Party"
    assert candidate[3] == 45
    assert candidate[6] == 0
    assert candidate[7] == True

def test_add_candidate_unauthorized(w3, election_contract, unauthorized_account):
    with pytest.raises(ContractLogicError, match="Only chairperson can add candidates"):
        election_contract.functions.addCandidate(
            "Unauthorized Candidate",
            "No Party",
            40,
            "Should not work",
            w3.keccak(text="image")
        ).transact({'from': unauthorized_account})

def test_add_multiple_candidates(w3, election_contract, owner, setup_election_with_candidates):
    candidates = setup_election_with_candidates
    
    total = election_contract.functions.total_candidates().call()
    assert total == len(candidates)
    
    all_candidates = election_contract.functions.getAllCandidates().call()
    assert len(all_candidates) == len(candidates)

def test_remove_candidate(w3, election_contract, owner):
    tx_hash = election_contract.functions.addCandidate(
        "To Be Removed",
        "Test Party",
        50,
        "Will be removed",
        w3.keccak(text="image")
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    candidate_id = election_contract.functions.total_candidates().call()
    
    tx_hash = election_contract.functions.removeCandidate(
        candidate_id
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    candidate = election_contract.functions.getCandidate(candidate_id).call()
    assert candidate[7] == False

def test_start_election(w3, election_contract, owner, setup_election_with_candidates):
    tx_hash = election_contract.functions.startElection().transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    state = election_contract.functions.state().call()
    assert state == 1

def test_start_election_without_candidates(w3, election_contract, owner):
    with pytest.raises(ContractLogicError, match="Need at least 2"):
        election_contract.functions.startElection().transact({'from': owner})

def test_pause_election(w3, election_contract, owner, setup_election_with_candidates):
    tx_hash = election_contract.functions.startElection().transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    tx_hash = election_contract.functions.pauseElection().transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    state = election_contract.functions.state().call()
    assert state == 2

def test_resume_election(w3, election_contract, owner, setup_election_with_candidates):
    tx_hash = election_contract.functions.startElection().transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    tx_hash = election_contract.functions.pauseElection().transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    tx_hash = election_contract.functions.resumeElection().transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    state = election_contract.functions.state().call()
    assert state == 1

def test_end_election(w3, election_contract, owner, setup_election_with_candidates):
    tx_hash = election_contract.functions.startElection().transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    tx_hash = election_contract.functions.endElection().transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    state = election_contract.functions.state().call()
    assert state == 3

def test_get_election_info(election_contract):
    info = election_contract.functions.getElectionInfo().call()
    
    assert info[0] == 1
    assert info[1] == "Test Election 2025"
    assert info[3] == "Presidential"
    assert info[6] == 0

def test_update_election_times(w3, election_contract, owner):
    current_time = int(time.time())
    new_start = current_time + 7200
    new_end = new_start + (10 * 24 * 3600)
    
    tx_hash = election_contract.functions.updateElectionTimes(
        new_start,
        new_end
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    start_time = election_contract.functions.start_time().call()
    end_time = election_contract.functions.end_time().call()
    
    assert start_time == new_start
    assert end_time == new_end

def test_transfer_chairperson(w3, election_contract, owner, chairperson):
    tx_hash = election_contract.functions.transferChairperson(
        chairperson
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    new_chair = election_contract.functions.chairperson().call()
    assert new_chair == chairperson