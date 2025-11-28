#!/usr/bin/env python3
"""
Verify deployed contracts are working correctly
"""

import sys
from pathlib import Path

sys.path.append(str(Path(__file__).parent.parent))

from scripts.utils.helpers import (
    load_deployment,
    get_network_config,
    get_web3,
    get_contract,
    print_header,
    print_success,
    print_info,
    print_error,
    print_warning
)

def verify_deployment():
    """Verify all deployed contracts"""
    print_header("Verifying Deployment")
    
    try:
        config = get_network_config()
        network = config['network']
        w3 = get_web3()
        
        print_info(f"Network: {network}")
        print_info(f"Chain ID: {w3.eth.chain_id}")
        print_info(f"Block Number: {w3.eth.block_number}\n")
        
        # Load deployments
        try:
            voting_token = load_deployment(network, "VotingToken")
            voter_registry = load_deployment(network, "VoterRegistry")
            election_factory = load_deployment(network, "ElectionFactory")
        except FileNotFoundError as e:
            print_error(f"Deployment not found: {str(e)}")
            print_error("Please deploy contracts first")
            return False
        
        all_verified = True
        
        # Verify VotingToken
        print_info("Verifying VotingToken...")
        try:
            token_contract = get_contract("VotingToken", voting_token['address'], w3)
            token_name = token_contract.functions.name().call()
            token_symbol = token_contract.functions.symbol().call()
            total_supply = token_contract.functions.totalSupply().call()
            print_success(f"  Name: {token_name}")
            print_success(f"  Symbol: {token_symbol}")
            print_success(f"  Total Supply: {total_supply}")
            print_success(f"  Address: {voting_token['address']}")
        except Exception as e:
            print_error(f"  Failed: {str(e)}")
            all_verified = False
        
        # Verify VoterRegistry
        print_info("\nVerifying VoterRegistry...")
        try:
            registry_contract = get_contract("VoterRegistry", voter_registry['address'], w3)
            min_age = registry_contract.functions.min_voting_age().call()
            total_voters = registry_contract.functions.total_voters().call()
            total_approved = registry_contract.functions.total_approved_voters().call()
            print_success(f"  Min Voting Age: {min_age}")
            print_success(f"  Total Voters: {total_voters}")
            print_success(f"  Total Approved: {total_approved}")
            print_success(f"  Address: {voter_registry['address']}")
        except Exception as e:
            print_error(f"  Failed: {str(e)}")
            all_verified = False
        
        # Verify ElectionFactory
        print_info("\nVerifying ElectionFactory...")
        try:
            factory_contract = get_contract("ElectionFactory", election_factory['address'], w3)
            factory_registry = factory_contract.functions.voter_registry().call()
            factory_token = factory_contract.functions.voting_token().call()
            print_success(f"  Voter Registry: {factory_registry}")
            print_success(f"  Voting Token: {factory_token}")
            print_success(f"  Address: {election_factory['address']}")
            
            # Verify addresses match
            if factory_registry.lower() == voter_registry['address'].lower():
                print_success("  Registry address matches!")
            else:
                print_warning("  Registry address mismatch!")
                all_verified = False
            
            if factory_token.lower() == voting_token['address'].lower():
                print_success("  Token address matches!")
            else:
                print_warning("  Token address mismatch!")
                all_verified = False
        except Exception as e:
            print_error(f"  Failed: {str(e)}")
            all_verified = False
        
        if all_verified:
            print_success("\nAll contracts verified successfully!")
            return True
        else:
            print_warning("\nSome verifications failed!")
            return False
            
    except Exception as e:
        print_error(f"Verification failed: {str(e)}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    if verify_deployment():
        print_success("\nDeployment verification complete!")
        sys.exit(0)
    else:
        print_error("\nDeployment verification failed!")
        sys.exit(1)

