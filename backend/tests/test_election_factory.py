"""
Tests for ElectionFactory contract
"""

import pytest
from web3.exceptions import ContractLogicError
import time

def test_factory_deployment(election_factory_contract, owner, voter_registry_contract, voting_token_contract):
    """Test factory is deployed correctly"""
    assert election_factory_contract.functions.owner().call() == owner
    assert election_factory_contract.functions.voter_registry().call() == voter_registry_contract.address
    assert election_factory_contract.functions.voting_token().call() == voting_token_contract.address
    assert election_factory_contract.functions.total_elections().call() == 0

def test_create_election(w3, election_factory_contract, owner):
    """Test creating a new election"""
    current_time = int(time.time())
    start_time = current_time + 3600
    end_time = start_time + (7 * 24 * 3600)
    
    tx_hash = election_factory_contract.functions.createElection(
        "Presidential Election 2025",
        "National presidential election",
        "Presidential",
        start_time,
        end_time,
        False
    ).transact({'from': owner, 'gas': 5000000})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    # Check election was created
    total_elections = election_factory_contract.functions.total_elections().call()
    assert total_elections == 1

def test_create_election_unauthorized(w3, election_factory_contract, unauthorized_account):
    """Test only owner can create elections"""
    current_time = int(time.time())
    start_time = current_time + 3600
    end_time = start_time + (7 * 24 * 3600)
    
    with pytest.raises(ContractLogicError, match="Only owner can create elections"):
        election_factory_contract.functions.createElection(
            "Unauthorized Election",
            "Should not work",
            "Presidential",
            start_time,
            end_time,
            False
        ).transact({'from': unauthorized_account})

def test_get_election(w3, election_factory_contract, owner):
    """Test getting election information"""
    current_time = int(time.time())
    start_time = current_time + 3600
    end_time = start_time + (7 * 24 * 3600)
    
    # Create election
    tx_hash = election_factory_contract.functions.createElection(
        "Test Election",
        "Test description",
        "Presidential",
        start_time,
        end_time,
        False
    ).transact({'from': owner, 'gas': 5000000})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    election_id = election_factory_contract.functions.total_elections().call()
    
    # Get election info
    election_info = election_factory_contract.functions.getElection(election_id).call()
    
    assert election_info[1] == election_id  # election_id
    assert election_info[2] == "Test Election"  # title
    assert election_info[3] == owner  # creator
    assert election_info[5] == True  # is_active

def test_get_all_elections(w3, election_factory_contract, owner):
    """Test getting all elections"""
    current_time = int(time.time())
    
    # Create multiple elections
    elections_to_create = [
        "Election 1",
        "Election 2",
        "Election 3"
    ]
    
    for title in elections_to_create:
        start_time = current_time + 3600
        end_time = start_time + (7 * 24 * 3600)
        
        tx_hash = election_factory_contract.functions.createElection(
            title,
            f"Description for {title}",
            "Presidential",
            start_time,
            end_time,
            False
        ).transact({'from': owner, 'gas': 5000000})
        w3.eth.wait_for_transaction_receipt(tx_hash)
    
    # Get all elections
    all_elections = election_factory_contract.functions.getAllElections().call()
    
    assert len(all_elections) == len(elections_to_create)

def test_get_active_elections(w3, election_factory_contract, owner):
    """Test getting only active elections"""
    current_time = int(time.time())
    start_time = current_time + 3600
    end_time = start_time + (7 * 24 * 3600)
    
    # Create elections
    tx_hash = election_factory_contract.functions.createElection(
        "Active Election 1",
        "Description",
        "Presidential",
        start_time,
        end_time,
        False
    ).transact({'from': owner, 'gas': 5000000})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    tx_hash = election_factory_contract.functions.createElection(
        "Active Election 2",
        "Description",
        "Presidential",
        start_time,
        end_time,
        False
    ).transact({'from': owner, 'gas': 5000000})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    # Get active elections
    active_elections = election_factory_contract.functions.getActiveElections().call()
    
    # All should be active initially
    for election in active_elections:
        assert election[5] == True  # is_active

def test_deactivate_election(w3, election_factory_contract, owner):
    """Test deactivating an election"""
    current_time = int(time.time())
    start_time = current_time + 3600
    end_time = start_time + (7 * 24 * 3600)
    
    # Create election
    tx_hash = election_factory_contract.functions.createElection(
        "To Be Deactivated",
        "Description",
        "Presidential",
        start_time,
        end_time,
        False
    ).transact({'from': owner, 'gas': 5000000})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    election_id = election_factory_contract.functions.total_elections().call()
    
    # Deactivate election
    tx_hash = election_factory_contract.functions.deactivateElection(
        election_id
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    # Check election is inactive
    election_info = election_factory_contract.functions.getElection(election_id).call()
    assert election_info[5] == False  # is_active

def test_get_elections_by_creator(w3, election_factory_contract, owner, chairperson):
    """Test getting elections by creator"""
    current_time = int(time.time())
    start_time = current_time + 3600
    end_time = start_time + (7 * 24 * 3600)
    
    # Create elections from owner
    for i in range(2):
        tx_hash = election_factory_contract.functions.createElection(
            f"Owner Election {i+1}",
            "Description",
            "Presidential",
            start_time,
            end_time,
            False
        ).transact({'from': owner, 'gas': 5000000})
        w3.eth.wait_for_transaction_receipt(tx_hash)
    
    # Get elections by owner
    owner_elections = election_factory_contract.functions.getElectionsByCreator(owner).call()
    
    # Check all are created by owner
    for election in owner_elections:
        assert election[3] == owner  # creator

def test_update_voter_registry(w3, election_factory_contract, owner, voter_registry_contract):
    """Test updating voter registry address"""
    # Create a new address (for testing)
    new_registry = w3.eth.accounts[9]
    
    tx_hash = election_factory_contract.functions.updateVoterRegistry(
        new_registry
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    # Check updated
    updated_registry = election_factory_contract.functions.voter_registry().call()
    assert updated_registry == new_registry

def test_update_voting_token(w3, election_factory_contract, owner, voting_token_contract):
    """Test updating voting token address"""
    # Create a new address (for testing)
    new_token = w3.eth.accounts[8]
    
    tx_hash = election_factory_contract.functions.updateVotingToken(
        new_token
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    # Check updated
    updated_token = election_factory_contract.functions.voting_token().call()
    assert updated_token == new_token

def test_transfer_ownership(w3, election_factory_contract, owner, chairperson):
    """Test transferring factory ownership"""
    tx_hash = election_factory_contract.functions.transferOwnership(
        chairperson
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    # Check new owner
    new_owner = election_factory_contract.functions.owner().call()
    assert new_owner == chairperson

def test_is_election_contract(w3, election_factory_contract, owner):
    """Test checking if address is an election contract"""
    current_time = int(time.time())
    start_time = current_time + 3600
    end_time = start_time + (7 * 24 * 3600)
    
    # Create election
    tx_hash = election_factory_contract.functions.createElection(
        "Test Election",
        "Description",
        "Presidential",
        start_time,
        end_time,
        False
    ).transact({'from': owner, 'gas': 5000000})
    receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
    
    election_id = election_factory_contract.functions.total_elections().call()
    election_info = election_factory_contract.functions.getElection(election_id).call()
    election_address = election_info[0]
    
    # Check if it's an election contract
    is_election = election_factory_contract.functions.isElectionContract(election_address).call()
    assert is_election == True
    
    # Check random address is not an election
    random_address = w3.eth.accounts[7]
    is_election = election_factory_contract.functions.isElectionContract(random_address).call()
    assert is_election == False