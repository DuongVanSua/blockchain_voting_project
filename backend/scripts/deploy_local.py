#!/usr/bin/env python3
"""
Deployment Script for Local Ganache Network
Uses the first account from Ganache automatically
"""

import sys
from pathlib import Path
import time

# Add parent directory to path
sys.path.append(str(Path(__file__).parent.parent))

from scripts.utils.helpers import (
    deploy_contract,
    get_web3,
    print_header,
    print_success,
    print_info,
    print_warning,
    print_error,
    Colors
)
from eth_account import Account

def deploy_all_contracts_local():
    """
    Deploy all contracts using the first Ganache account
    """
    print_header("Blockchain Voting System - Local Deployment")
    
    # Get Web3
    w3 = get_web3()
    
    # Get the first account from Ganache
    accounts = w3.eth.accounts
    if not accounts:
        raise ValueError("No accounts available in Ganache. Make sure Ganache is running.")
    
    deployer_address = accounts[0]
    print_info(f"Using Ganache account: {deployer_address}")
    
    # Get balance
    balance = w3.eth.get_balance(deployer_address)
    balance_eth = w3.from_wei(balance, 'ether')
    print_info(f"Account balance: {balance_eth} ETH")
    
    if balance == 0:
        print_warning("Account has 0 ETH. This might cause deployment issues.")
    
    # Use the private key from Ganache account 0
    # From current Ganache instance:
    # Account 0: 0x2cE84aF41aaAFd7D1B2A2de3D6aF86782d83F831
    # Private Key: 0xbfe471a937a9adaecaf860bdca9ff4d88ba5ea66dc130cfd3e0c81540514c717
    ganache_private_key = '0xbfe471a937a9adaecaf860bdca9ff4d88ba5ea66dc130cfd3e0c81540514c717'
    account = Account.from_key(ganache_private_key)
    
    deployments = {}
    
    # ============================================================
    # STEP 1: Deploy VotingToken
    # ============================================================
    print_header("Step 1: Deploying VotingToken")
    
    try:
        voting_token = deploy_contract(
            contract_name="VotingToken",
            constructor_args=[
                "Voting Token",  # name
                "VOTE"          # symbol
            ],
            account=account,
            w3=w3
        )
        deployments['VotingToken'] = voting_token
        print_success(f"VotingToken deployed at: {voting_token['address']}")
        time.sleep(2)
    except Exception as e:
        print_error(f"Failed to deploy VotingToken: {e}")
        raise
    
    # ============================================================
    # STEP 2: Deploy VoterRegistry
    # ============================================================
    print_header("Step 2: Deploying VoterRegistry")
    
    try:
        voter_registry = deploy_contract(
            contract_name="VoterRegistry",
            constructor_args=[18],  # min_voting_age
            account=account,
            w3=w3,
            from_address=deployer_address
        )
        deployments['VoterRegistry'] = voter_registry
        print_success(f"VoterRegistry deployed at: {voter_registry['address']}")
        time.sleep(2)
    except Exception as e:
        print_error(f"Failed to deploy VoterRegistry: {e}")
        raise
    
    # ============================================================
    # STEP 3: Deploy ElectionFactory
    # ============================================================
    print_header("Step 3: Deploying ElectionFactory")
    
    try:
        election_factory = deploy_contract(
            contract_name="ElectionFactory",
            constructor_args=[
                voter_registry['address'],
                voting_token['address']
            ],
            account=account,
            w3=w3,
            from_address=deployer_address
        )
        deployments['ElectionFactory'] = election_factory
        print_success(f"ElectionFactory deployed at: {election_factory['address']}")
        time.sleep(2)
    except Exception as e:
        print_error(f"Failed to deploy ElectionFactory: {e}")
        raise
    
    # ============================================================
    # Print Summary
    # ============================================================
    print_header("Deployment Summary")
    print_success("All contracts deployed successfully!")
    print("\nContract Addresses:")
    print(f"  VotingToken:    {deployments['VotingToken']['address']}")
    print(f"  VoterRegistry:  {deployments['VoterRegistry']['address']}")
    print(f"  ElectionFactory: {deployments['ElectionFactory']['address']}")
    
    print_warning("IMPORTANT: Update these addresses in frontend/src/config/contracts.js")
    
    return deployments

if __name__ == "__main__":
    try:
        deployments = deploy_all_contracts_local()
        print_success("\nDeployment completed successfully!")
    except Exception as e:
        print_error("\nDeployment Failed!")
        print_error(f"Error: {e}")
        sys.exit(1)

