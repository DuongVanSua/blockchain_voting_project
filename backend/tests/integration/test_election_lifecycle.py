"""
Integration test for complete election lifecycle
"""

import pytest
import time

def test_election_lifecycle(
    w3,
    voting_token_contract,
    voter_registry_contract,
    election_factory_contract,
    owner,
    chairperson,
    voter1,
    voter2
):
    """Test complete election lifecycle from creation to finalization"""
    
    print("\n=== ELECTION LIFECYCLE TEST ===\n")
    
    # ============================================================
    # PHASE 1: SYSTEM SETUP
    # ============================================================
    print("PHASE 1: System Setup")
    
    # Add factory as minter
    tx_hash = voting_token_contract.functions.addMinter(
        election_factory_contract.address
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    print("✓ ElectionFactory added as minter")
    
    # Add chairperson
    tx_hash = voter_registry_contract.functions.addChairperson(
        chairperson
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    print("✓ Chairperson added")
    
    # ============================================================
    # PHASE 2: VOTER REGISTRATION
    # ============================================================
    print("\nPHASE 2: Voter Registration")
    
    voters = [
        (voter1, "VID001", "Test Voter 1", 30),
        (voter2, "VID002", "Test Voter 2", 35)
    ]
    
    for voter, voter_id, name, age in voters:
        # Register
        kyc_hash = w3.keccak(text=f"{voter_id}_kyc")
        tx_hash = voter_registry_contract.functions.registerVoter(
            voter_id, name, age, kyc_hash
        ).transact({'from': voter})
        w3.eth.wait_for_transaction_receipt(tx_hash)
        
        # Approve
        tx_hash = voter_registry_contract.functions.approveVoter(
            voter
        ).transact({'from': chairperson})
        w3.eth.wait_for_transaction_receipt(tx_hash)
        
        # Mint token
        tx_hash = voting_token_contract.functions.mint(
            voter,
            w3.to_wei(1, 'ether')
        ).transact({'from': owner})
        w3.eth.wait_for_transaction_receipt(tx_hash)
        
        print(f"✓ {name} registered and approved")
    
    total_approved = voter_registry_contract.functions.total_approved_voters().call()
    print(f"✓ Total approved voters: {total_approved}")
    
    # ============================================================
    # PHASE 3: ELECTION CREATION
    # ============================================================
    print("\nPHASE 3: Election Creation")
    
    current_time = int(time.time())
    start_time = current_time + 60  # Start in 1 minute
    end_time = start_time + 300  # End 5 minutes after start
    
    tx_hash = election_factory_contract.functions.createElection(
        "Lifecycle Test Election",
        "Testing complete election lifecycle",
        "Test",
        start_time,
        end_time,
        True
    ).transact({'from': owner, 'gas': 5000000})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    election_id = election_factory_contract.functions.total_elections().call()
    print(f"✓ Election created with ID: {election_id}")
    
    # Get election contract
    election_info = election_factory_contract.functions.getElection(election_id).call()
    election_address = election_info[0]
    
    from scripts.utils.helpers import get_contract
    election = get_contract("Election", election_address, w3)
    
    # ============================================================
    # PHASE 4: CANDIDATE MANAGEMENT
    # ============================================================
    print("\nPHASE 4: Candidate Management")
    
    candidates = [
        ("Candidate A", "Party A", 40, "Policy A"),
        ("Candidate B", "Party B", 45, "Policy B"),
        ("Candidate C", "Party C", 38, "Policy C")
    ]
    
    for name, party, age, manifesto in candidates:
        image_hash = w3.keccak(text=f"{name}_image")
        tx_hash = election.functions.addCandidate(
            name, party, age, manifesto, image_hash
        ).transact({'from': owner})
        w3.eth.wait_for_transaction_receipt(tx_hash)
        print(f"✓ {name} added")
    
    total_candidates = election.functions.total_candidates().call()
    print(f"✓ Total candidates: {total_candidates}")
    
    # ============================================================
    # PHASE 5: ELECTION START
    # ============================================================
    print("\nPHASE 5: Election Start")
    
    # Wait for start time
    print(f"Waiting for election start time...")
    while int(time.time()) < start_time:
        remaining = start_time - int(time.time())
        if remaining % 10 == 0 and remaining > 0:
            print(f"  {remaining} seconds remaining...")
        time.sleep(1)
    
    # Start election
    tx_hash = election.functions.startElection().transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    print("✓ Election started")
    
    state = election.functions.state().call()
    assert state == 1  # ONGOING
    
    # ============================================================
    # PHASE 6: VOTING
    # ============================================================
    print("\nPHASE 6: Voting")
    
    # Voter 1 votes for Candidate A
    vote_hash_1 = w3.keccak(text=f"{voter1}_vote_{int(time.time())}")
    tx_hash = election.functions.vote(1, vote_hash_1).transact({'from': voter1, 'gas': 500000})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    print(f"✓ Voter 1 voted for Candidate A")
    
    # Voter 2 votes for Candidate B
    vote_hash_2 = w3.keccak(text=f"{voter2}_vote_{int(time.time())}")
    tx_hash = election.functions.vote(2, vote_hash_2).transact({'from': voter2, 'gas': 500000})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    print(f"✓ Voter 2 voted for Candidate B")
    
    total_votes = election.functions.total_votes().call()
    print(f"✓ Total votes cast: {total_votes}")
    
    # Check realtime results
    results = election.functions.getResults().call()
    print("\nCurrent Results:")
    for candidate in results:
        print(f"  {candidate[1]}: {candidate[6]} votes")
    
    # ============================================================
    # PHASE 7: ELECTION END
    # ============================================================
    print("\nPHASE 7: Election End")
    
    # End election
    tx_hash = election.functions.endElection().transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    print("✓ Election ended")
    
    state = election.functions.state().call()
    assert state == 3  # ENDED
    
    # ============================================================
    # PHASE 8: FINALIZATION
    # ============================================================
    print("\nPHASE 8: Finalization")
    
    # Finalize election
    tx_hash = election.functions.finalizeElection().transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    print("✓ Election finalized")
    
    state = election.functions.state().call()
    assert state == 4  # FINALIZED
    
    # Get winner
    winner = election.functions.getWinner().call()
    winner_id = election.functions.winner_id().call()
    winner_votes = election.functions.winner_vote_count().call()
    
    print(f"\n🏆 WINNER: {winner[1]} ({winner[2]})")
    print(f"   Votes: {winner_votes}")
    print(f"   Candidate ID: {winner_id}")
    
    # ============================================================
    # PHASE 9: VERIFICATION
    # ============================================================
    print("\nPHASE 9: Verification")
    
    # Verify vote 1
    is_valid_1 = election.functions.verifyVote(voter1, vote_hash_1).call()
    assert is_valid_1 == True
    print(f"✓ Voter 1's vote verified")
    
    # Verify vote 2
    is_valid_2 = election.functions.verifyVote(voter2, vote_hash_2).call()
    assert is_valid_2 == True
    print(f"✓ Voter 2's vote verified")
    
    # Get final results
    final_results = election.functions.getResults().call()
    print("\nFinal Results:")
    for candidate in final_results:
        print(f"  {candidate[1]} ({candidate[2]}): {candidate[6]} votes")
    
    print("\n=== ELECTION LIFECYCLE TEST COMPLETED SUCCESSFULLY ===\n")

def test_pause_and_resume_lifecycle(
    w3,
    voter_registry_contract,
    election_factory_contract,
    owner,
    voter1
):
    """Test pausing and resuming election"""
    
    print("\n=== PAUSE/RESUME LIFECYCLE TEST ===\n")
    
    # Setup voter
    kyc_hash = w3.keccak(text="pause_test_voter")
    tx_hash = voter_registry_contract.functions.registerVoter(
        "PAUSE001", "Pause Voter", 25, kyc_hash
    ).transact({'from': voter1})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    tx_hash = voter_registry_contract.functions.approveVoter(voter1).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    # Create election
    current_time = int(time.time())
    start_time = current_time + 30
    end_time = start_time + 300
    
    tx_hash = election_factory_contract.functions.createElection(
        "Pause Test Election",
        "Testing pause/resume",
        "Test",
        start_time,
        end_time,
        True
    ).transact({'from': owner, 'gas': 5000000})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    election_id = election_factory_contract.functions.total_elections().call()
    election_info = election_factory_contract.functions.getElection(election_id).call()
    election_address = election_info[0]
    
    from scripts.utils.helpers import get_contract
    election = get_contract("Election", election_address, w3)
    
    # Add candidates
    for i in range(2):
        image_hash = w3.keccak(text=f"candidate_{i}")
        tx_hash = election.functions.addCandidate(
            f"Candidate {i+1}", f"Party {i+1}", 40, "Policy", image_hash
        ).transact({'from': owner})
        w3.eth.wait_for_transaction_receipt(tx_hash)
    
    # Wait and start
    while int(time.time()) < start_time:
        time.sleep(1)
    
    tx_hash = election.functions.startElection().transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    print("✓ Election started")
    
    # Pause election
    tx_hash = election.functions.pauseElection().transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    print("✓ Election paused")
    
    state = election.functions.state().call()
    assert state == 2  # PAUSED
    
    # Resume election
    tx_hash = election.functions.resumeElection().transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    print("✓ Election resumed")
    
    state = election.functions.state().call()
    assert state == 1  # ONGOING
    
    print("\n=== PAUSE/RESUME TEST COMPLETED ===\n")