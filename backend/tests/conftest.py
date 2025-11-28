"""
Pytest configuration and fixtures for smart contract tests
"""

import pytest
from web3 import Web3
from eth_account import Account
import time

# Import deployment helpers
import sys
from pathlib import Path
sys.path.append(str(Path(__file__).parent.parent))

from scripts.utils.helpers import compile_contract

@pytest.fixture(scope="session")
def w3():
    """Web3 instance connected to local test network"""
    web3 = Web3(Web3.HTTPProvider("http://127.0.0.1:8545"))
    
    # Wait for connection
    timeout = 10
    start = time.time()
    while not web3.is_connected() and time.time() - start < timeout:
        time.sleep(0.1)
    
    if not web3.is_connected():
        pytest.skip("Local Ethereum node not running. Start Ganache or Hardhat node.")
    
    return web3

@pytest.fixture(scope="session")
def accounts(w3):
    """List of test accounts"""
    return w3.eth.accounts

@pytest.fixture(scope="session")
def owner(accounts):
    """Contract owner account"""
    return accounts[0]

@pytest.fixture(scope="session")
def chairperson(accounts):
    """Chairperson account"""
    return accounts[1]

@pytest.fixture(scope="session")
def voter1(accounts):
    """Test voter 1"""
    return accounts[2]

@pytest.fixture(scope="session")
def voter2(accounts):
    """Test voter 2"""
    return accounts[3]

@pytest.fixture(scope="session")
def voter3(accounts):
    """Test voter 3"""
    return accounts[4]

@pytest.fixture(scope="session")
def unauthorized_account(accounts):
    """Unauthorized account for testing access control"""
    return accounts[5]

@pytest.fixture(scope="session")
def voting_token_contract(w3, owner):
    """Deploy VotingToken contract"""
    compiled = compile_contract("VotingToken")
    
    Contract = w3.eth.contract(
        abi=compiled['abi'],
        bytecode=compiled['bytecode']
    )
    
    # Deploy
    tx_hash = Contract.constructor(
        "Voting Token",  # name
        "VOTE"          # symbol
    ).transact({'from': owner})
    
    tx_receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
    contract = w3.eth.contract(
        address=tx_receipt.contractAddress,
        abi=compiled['abi']
    )
    
    return contract

@pytest.fixture(scope="session")
def voter_registry_contract(w3, owner):
    """Deploy VoterRegistry contract"""
    compiled = compile_contract("VoterRegistry")
    
    Contract = w3.eth.contract(
        abi=compiled['abi'],
        bytecode=compiled['bytecode']
    )
    
    # Deploy with min voting age = 18
    tx_hash = Contract.constructor(18).transact({'from': owner})
    
    tx_receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
    contract = w3.eth.contract(
        address=tx_receipt.contractAddress,
        abi=compiled['abi']
    )
    
    return contract

@pytest.fixture(scope="session")
def election_factory_contract(w3, owner, voter_registry_contract, voting_token_contract):
    """Deploy ElectionFactory contract"""
    compiled = compile_contract("ElectionFactory")
    
    Contract = w3.eth.contract(
        abi=compiled['abi'],
        bytecode=compiled['bytecode']
    )
    
    # Deploy
    tx_hash = Contract.constructor(
        voter_registry_contract.address,
        voting_token_contract.address
    ).transact({'from': owner})
    
    tx_receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
    contract = w3.eth.contract(
        address=tx_receipt.contractAddress,
        abi=compiled['abi']
    )
    
    return contract

@pytest.fixture(scope="session")
def election_contract(w3, owner, voter_registry_contract, voting_token_contract):
    """Deploy Election contract"""
    compiled = compile_contract("Election")
    
    Contract = w3.eth.contract(
        abi=compiled['abi'],
        bytecode=compiled['bytecode']
    )
    
    # Election parameters
    current_time = int(time.time())
    start_time = current_time + 3600  # 1 hour from now
    end_time = start_time + (7 * 24 * 3600)  # 7 days after start
    
    # Deploy
    tx_hash = Contract.constructor(
        1,  # election_id
        "Test Election 2025",  # title
        "This is a test election for unit testing",  # description
        "Presidential",  # election_type
        voter_registry_contract.address,
        voting_token_contract.address,
        start_time,
        end_time,
        False  # allow_realtime_results
    ).transact({'from': owner, 'gas': 5000000})
    
    tx_receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
    contract = w3.eth.contract(
        address=tx_receipt.contractAddress,
        abi=compiled['abi']
    )
    
    return contract

@pytest.fixture
def setup_approved_voter(w3, voter_registry_contract, voting_token_contract, owner, voter1):
    """Setup an approved voter with voting token"""
    # Register voter
    kyc_hash = w3.keccak(text=f"voter1_kyc_data")
    
    tx_hash = voter_registry_contract.functions.registerVoter(
        "ID001",  # voter_id
        "Test Voter One",  # name
        25,  # age
        kyc_hash
    ).transact({'from': voter1})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    # Approve voter
    tx_hash = voter_registry_contract.functions.approveVoter(
        voter1
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    # Mint voting token
    tx_hash = voting_token_contract.functions.mint(
        voter1,
        w3.to_wei(1, 'ether')
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)
    
    return voter1

@pytest.fixture
def setup_election_with_candidates(w3, election_contract, owner):
    """Setup election with test candidates"""
    candidates = [
        {
            'name': 'John Doe',
            'party': 'Democratic Party',
            'age': 45,
            'manifesto': 'Making democracy better for everyone',
            'image_hash': w3.keccak(text='john_doe_image')
        },
        {
            'name': 'Jane Smith',
            'party': 'Republican Party',
            'age': 50,
            'manifesto': 'Strong leadership for the future',
            'image_hash': w3.keccak(text='jane_smith_image')
        },
        {
            'name': 'Bob Johnson',
            'party': 'Independent',
            'age': 42,
            'manifesto': 'Change we can believe in',
            'image_hash': w3.keccak(text='bob_johnson_image')
        }
    ]
    
    for candidate in candidates:
        tx_hash = election_contract.functions.addCandidate(
            candidate['name'],
            candidate['party'],
            candidate['age'],
            candidate['manifesto'],
            candidate['image_hash']
        ).transact({'from': owner})
        w3.eth.wait_for_transaction_receipt(tx_hash)
    
    return candidates

@pytest.fixture
def current_timestamp():
    """Get current timestamp"""
    return int(time.time())