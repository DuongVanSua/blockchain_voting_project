"""
Integration test for complete voting flow
"""

import pytest
from web3.exceptions import ContractLogicError
import time

@pytest.fixture(scope="module")
def setup_complete_system(
    w3,
    voting_token_contract,
    voter_registry_contract,
    election_factory_contract,
    owner,
    voter1,
    voter2,
    voter3
):
    """Setup complete voting system with voters and election"""
    
    # 1. Add factory as minter
    tx_hash = voting_token_contract.functions.addMinter(
        election_factory_contract.address
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    # 2. Add owner as minter for manual token distribution
    tx_hash = voting_token_contract.functions.addMinter(
        owner
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    # 3. Register voters
    voters = [
        (voter1, "ID001", "Alice Johnson", 25),
        (voter2, "ID002", "Bob Smith", 30),
        (voter3, "ID003", "Charlie Brown", 28)
    ]
    
    for voter, voter_id, name, age in voters:
        kyc_hash = w3.keccak(text=f"{voter_id}_{name}_{age}")
        
        tx_hash = voter_registry_contract.functions.registerVoter(
            voter_id,
            name,
            age,
            kyc_hash
        ).transact({'from': voter})
        w3.eth.wait_for_transaction_receipt(tx_hash)
    
    # 4. Approve voters and mint tokens
    for voter, _, _, _ in voters:
        # Approve
        tx_hash = voter_registry_contract.functions.approveVoter(
            voter
        ).transact({'from': owner})
        w3.eth.wait_for_transaction_receipt(tx_hash)
        
        # Mint token
        tx_hash = voting_token_contract.functions.mint(
            voter,
            w3.to_wei(1, 'ether')
        ).transact({'from': owner})
        w3.eth.wait_for_transaction_receipt(tx_hash)
    
    # 5. Create election
    current_time = int(time.time())
    start_time = current_time + 100  # Start in 100 seconds
    end_time = start_time + 3600  # End 1 hour after start
    
    tx_hash = election_factory_contract.functions.createElection(
        "Integration Test Election 2025",
        "Complete system integration test",
        "Presidential",
        start_time,
        end_time,
        True  # Allow realtime results for testing
    ).transact({'from': owner, 'gas': 5000000})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    election_id = election_factory_contract.functions.total_elections().call()
    election_info = election_factory_contract.functions.getElection(election_id).call()
    election_address = election_info[0]
    
    # Get election contract
    from scripts.utils.helpers import get_contract
    election_contract = get_contract("Election", election_address, w3)
    
    # 6. Add candidates
    candidates = [
        ("John Doe", "Democratic Party", 45, "Progressive policies"),
        ("Jane Smith", "Republican Party", 50, "Conservative values"),
        ("Bob Johnson", "Independent", 42, "Balanced approach")
    ]
    
    for name, party, age, manifesto in candidates:
        image_hash = w3.keccak(text=f"{name}_image")
        
        tx_hash = election_contract.functions.addCandidate(
            name,
            party,
            age,
            manifesto,
            image_hash
        ).transact({'from': owner})
        w3.eth.wait_for_transaction_receipt(tx_hash)
    
    # 7. Wait for election start time
    while int(time.time()) < start_time:
        time.sleep(1)
    
    # 8. Start election
    tx_hash = election_contract.functions.startElection().transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    return {
        'election': election_contract,
        'election_id': election_id,
        'voters': [voter1, voter2, voter3],
        'candidates': candidates
    }

def test_complete_voting_flow(w3, setup_complete_system, voter1, voter2, voter3):
    """Test complete voting flow from registration to results"""
    
    election = setup_complete_system['election']
    voters = setup_complete_system['voters']
    
    print("\n=== COMPLETE VOTING FLOW TEST ===\n")
    
    # Step 1: Verify election is ongoing
    state = election.functions.state().call()
    assert state == 1, "Election should be ONGOING"
    print("✓ Election is ONGOING")
    
    # Step 2: Each voter casts a vote
    votes = [
        (voter1, 1),  # Alice votes for John Doe
        (voter2, 2),  # Bob votes for Jane Smith
        (voter3, 1)   # Charlie votes for John Doe
    ]
    
    for voter, candidate_id in votes:
        # Create vote hash
        vote_hash = w3.keccak(text=f"{voter}_{candidate_id}_{int(time.time())}")
        
        # Cast vote
        tx_hash = election.functions.vote(
            candidate_id,
            vote_hash
        ).transact({'from': voter, 'gas': 500000})
        receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
        
        assert receipt['status'] == 1, f"Vote from {voter} failed"
        
        # Verify voter has voted
        has_voted = election.functions.hasVoterVoted(voter).call()
        assert has_voted == True
        
        print(f"✓ {voter} successfully voted for candidate {candidate_id}")
    
    # Step 3: Verify total votes
    total_votes = election.functions.total_votes().call()
    assert total_votes == len(votes), f"Expected {len(votes)} votes, got {total_votes}"
    print(f"✓ Total votes cast: {total_votes}")
    
    # Step 4: Check results (realtime enabled)
    results = election.functions.getResults().call()
    
    print("\n=== VOTING RESULTS ===")
    for candidate in results:
        print(f"{candidate[1]} ({candidate[2]}): {candidate[6]} votes")
    
    # Step 5: Verify vote counts
    candidate_1 = election.functions.getCandidate(1).call()
    candidate_2 = election.functions.getCandidate(2).call()
    
    assert candidate_1[6] == 2, "Candidate 1 should have 2 votes"
    assert candidate_2[6] == 1, "Candidate 2 should have 1 vote"
    print("✓ Vote counts verified")
    
    # Step 6: Verify voters cannot vote again
    with pytest.raises(ContractLogicError, match="Already voted"):
        vote_hash = w3.keccak(text="duplicate_vote")
        election.functions.vote(1, vote_hash).transact({'from': voter1})
    print("✓ Duplicate voting prevented")
    
    # Step 7: End election
    tx_hash = election.functions.endElection().transact({'from': election.functions.chairperson().call()})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    state = election.functions.state().call()
    assert state == 3, "Election should be ENDED"
    print("✓ Election ended")
    
    # Step 8: Finalize election
    tx_hash = election.functions.finalizeElection().transact({'from': election.functions.chairperson().call()})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    state = election.functions.state().call()
    assert state == 4, "Election should be FINALIZED"
    print("✓ Election finalized")
    
    # Step 9: Get winner
    winner = election.functions.getWinner().call()
    assert winner[0] == 1, "John Doe should be the winner"
    assert winner[6] == 2, "Winner should have 2 votes"
    
    print(f"\n=== WINNER ===")
    print(f"🏆 {winner[1]} ({winner[2]}) with {winner[6]} votes")
    
    print("\n=== COMPLETE VOTING FLOW TEST PASSED ===\n")

def test_voter_without_token_cannot_vote(w3, setup_complete_system, accounts):
    """Test that voters without tokens cannot vote"""
    
    election = setup_complete_system['election']
    unauthorized_voter = accounts[6]
    
    vote_hash = w3.keccak(text="unauthorized_vote")
    
    with pytest.raises(ContractLogicError, match="Voter not eligible|Insufficient voting tokens"):
        election.functions.vote(1, vote_hash).transact({'from': unauthorized_voter})

def test_vote_verification(w3, setup_complete_system, voter1):
    """Test vote verification using hash"""
    
    election = setup_complete_system['election']
    
    # Get vote receipt
    receipt = election.functions.getVoteReceipt(voter1).call()
    
    voter_address = receipt[0]
    candidate_id = receipt[1]
    vote_hash = receipt[3]
    
    assert voter_address == voter1
    
    # Verify vote
    is_valid = election.functions.verifyVote(voter1, vote_hash).call()
    assert is_valid == True
    
    # Try with wrong hash
    wrong_hash = w3.keccak(text="wrong_hash")
    is_valid = election.functions.verifyVote(voter1, wrong_hash).call()
    assert is_valid == False

def test_election_cannot_start_without_candidates(w3, election_factory_contract, owner):
    """Test election cannot start without minimum candidates"""
    
    current_time = int(time.time())
    start_time = current_time + 100
    end_time = start_time + 3600
    
    # Create election
    tx_hash = election_factory_contract.functions.createElection(
        "Empty Election",
        "No candidates",
        "Presidential",
        start_time,
        end_time,
        False
    ).transact({'from': owner, 'gas': 5000000})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    election_id = election_factory_contract.functions.total_elections().call()
    election_info = election_factory_contract.functions.getElection(election_id).call()
    election_address = election_info[0]
    
    from scripts.utils.helpers import get_contract
    election = get_contract("Election", election_address, w3)
    
    # Wait for start time
    while int(time.time()) < start_time:
        time.sleep(1)
    
    # Try to start without candidates
    with pytest.raises(ContractLogicError, match="Need at least 2"):
        election.functions.startElection().transact({'from': owner})