import sys
import time
from pathlib import Path

sys.path.append(str(Path(__file__).parent.parent))

from scripts.utils.helpers import (
    deploy_contract,
    get_web3,
    get_contract,
    send_transaction,
    print_header,
    print_success,
    print_info,
    print_warning,
    print_error,
    Colors
)

def deploy_all_contracts_local():
    print_header("Blockchain Voting System - Local Deployment")

    w3 = get_web3()

    accounts = w3.eth.accounts
    if not accounts:
        raise ValueError("No accounts available in Ganache. Make sure Ganache is running.")

    deployer_address = accounts[0]
    print_info(f"Using Ganache account: {deployer_address}")

    balance = w3.eth.get_balance(deployer_address)
    balance_eth = w3.from_wei(balance, 'ether')
    print_info(f"Account balance: {balance_eth} ETH")

    if balance == 0:
        print_error("Account has 0 ETH. Cannot deploy contracts.")
        raise ValueError("Insufficient funds")

    deployments = {}

    print_header("Step 1: Deploying VotingToken")
    try:
        voting_token = deploy_contract(
            contract_name="VotingToken",
            constructor_args=["Voting Token", "VOTE"],
            account=None,
            w3=w3,
            from_address=deployer_address
        )
        deployments['VotingToken'] = voting_token
        print_success(f"VotingToken deployed at: {voting_token['address']}")
        time.sleep(2)
    except Exception as e:
        print_error(f"Failed to deploy VotingToken: {e}")
        raise

    print_header("Step 2: Deploying VoterRegistry")
    try:
        voter_registry = deploy_contract(
            contract_name="VoterRegistry",
            constructor_args=[18],
            account=None,
            w3=w3,
            from_address=deployer_address
        )
        deployments['VoterRegistry'] = voter_registry
        print_success(f"VoterRegistry deployed at: {voter_registry['address']}")
        time.sleep(2)
    except Exception as e:
        print_error(f"Failed to deploy VoterRegistry: {e}")
        raise

    print_header("Step 3: Deploying Election (Blueprint)")
    election_blueprint = None
    try:
        current_time = int(time.time())
        future_start = current_time + 7200
        future_end = future_start + 86400
        print_info(f"Current time: {current_time}")
        print_info(f"Start time: {future_start} (in {future_start - current_time} seconds)")
        print_info(f"End time: {future_end}")
        
        election_blueprint = deploy_contract(
            contract_name="Election",
            constructor_args=[
                1,
                "Blueprint Election",
                "This is a blueprint contract for creating election instances",
                "BLUEPRINT",
                voter_registry['address'],
                voting_token['address'],
                future_start,
                future_end,
                True
            ],
            account=None,
            w3=w3,
            from_address=deployer_address,
            gas_limit=8000000
        )
        deployments['ElectionBlueprint'] = election_blueprint
        print_success(f"Election Blueprint deployed at: {election_blueprint['address']}")
        time.sleep(2)
    except Exception as e:
        error_msg = str(e)
        if 'invalid opcode' in error_msg.lower() or 'create_from_blueprint' in error_msg.lower():
            print_warning("⚠️  WARNING: Election Blueprint cannot be deployed on Ganache!")
            print_warning("This is a known limitation of Ganache with Vyper's 'create_from_blueprint' opcode.")
            print_warning("")
            print_warning("🔧 SOLUTIONS:")
            print_warning("1. Use Hardhat Network instead of Ganache")
            print_warning("2. Deploy to a testnet (Sepolia/Goerli)")
            print_warning("3. For now, ElectionFactory will be deployed without blueprint")
            print_warning("   (You can set blueprint later using scripts/set_blueprint.py)")
            print_warning("")
            print_info("Continuing with ElectionFactory deployment (without blueprint)...")
            election_blueprint = None
        else:
            print_error(f"Failed to deploy Election Blueprint: {e}")
            raise

    print_header("Step 4: Deploying ElectionFactory")
    try:
        election_factory = deploy_contract(
            contract_name="ElectionFactory",
            constructor_args=[
                voter_registry['address'],
                voting_token['address']
            ],
            account=None,
            w3=w3,
            from_address=deployer_address
        )
        deployments['ElectionFactory'] = election_factory
        print_success(f"ElectionFactory deployed at: {election_factory['address']}")
        time.sleep(2)
    except Exception as e:
        print_error(f"Failed to deploy ElectionFactory: {e}")
        raise

    print_header("Step 5: Setting Election Blueprint in Factory")
    if election_blueprint:
        try:
            factory_contract = get_contract('ElectionFactory', election_factory['address'], w3)
            
            receipt = send_transaction(
                factory_contract,
                'setElectionBlueprint',
                [election_blueprint['address']],
                account=None,
                w3=w3,
                from_address=deployer_address
            )
            
            if receipt['status'] == 1:
                print_success(f"Election Blueprint set successfully in Factory")
            else:
                print_error("Failed to set Election Blueprint")
                raise Exception("Failed to set blueprint")
            time.sleep(2)
        except Exception as e:
            print_error(f"Failed to set Election Blueprint: {e}")
            raise
    else:
        print_warning("⚠️  Skipping blueprint setup (Election Blueprint not deployed)")
        print_warning("ElectionFactory is deployed but blueprint is not set.")
        print_warning("You cannot create elections until blueprint is set.")
        print_warning("")
        print_warning("To set blueprint later:")
        print_warning("  1. Deploy Election Blueprint on Hardhat Network or testnet")
        print_warning("  2. Run: python scripts/set_blueprint.py")

    print_header("Deployment Summary")
    if election_blueprint:
        print_success("All contracts deployed successfully!")
    else:
        print_warning("⚠️  Partial deployment completed (Election Blueprint skipped)")
    print("\nContract Addresses:")
    print(f"  VotingToken:    {deployments['VotingToken']['address']}")
    print(f"  VoterRegistry:  {deployments['VoterRegistry']['address']}")
    if election_blueprint:
        print(f"  ElectionBlueprint: {deployments['ElectionBlueprint']['address']}")
    else:
        print(f"  ElectionBlueprint: NOT DEPLOYED (Ganache limitation)")
    print(f"  ElectionFactory: {deployments['ElectionFactory']['address']}")

    print_warning("IMPORTANT: Update these addresses in frontend/src/config/contracts.js")
    
    if not election_blueprint:
        print_warning("")
        print_warning("⚠️  NEXT STEPS:")
        print_warning("1. Deploy Election Blueprint on Hardhat Network or testnet")
        print_warning("2. Or use an existing Election contract as blueprint")
        print_warning("3. Run: python scripts/set_blueprint.py to set it in Factory")

    return deployments

if __name__ == "__main__":
    try:
        deployments = deploy_all_contracts_local()
        print_success("\nDeployment completed successfully!")
    except Exception as e:
        print_error("\nDeployment Failed!")
        print_error(f"Error: {e}")
        sys.exit(1)