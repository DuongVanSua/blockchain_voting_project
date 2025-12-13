import sys
from pathlib import Path

sys.path.append(str(Path(__file__).parent.parent))

from scripts.utils.helpers import (
    get_web3,
    get_contract,
    load_deployment,
    send_transaction,
    print_header,
    print_success,
    print_info,
    print_error,
    print_warning,
)

def set_election_blueprint():
    print_header("Setting Election Blueprint in ElectionFactory")
    
    w3 = get_web3()
    accounts = w3.eth.accounts
    if not accounts:
        raise ValueError("No accounts available in Ganache. Make sure Ganache is running.")
    
    deployer_address = accounts[0]
    print_info(f"Using Ganache account: {deployer_address}")
    
    try:
        factory_data = load_deployment('localhost', 'ElectionFactory')
        factory_address = factory_data['address']
        print_info(f"ElectionFactory: {factory_address}")
    except FileNotFoundError:
        print_error("ElectionFactory not found. Please deploy it first!")
        raise
    
    factory_contract = get_contract('ElectionFactory', factory_address, w3)
    
    try:
        current_blueprint = factory_contract.functions.election_blueprint().call()
        if current_blueprint and current_blueprint != '0x0000000000000000000000000000000000000000':
            print_success(f"Election Blueprint is already set: {current_blueprint}")
            return current_blueprint
    except Exception as e:
        print_warning(f"Could not check current blueprint: {e}")
    
    blueprint_address = None
    
    try:
        blueprint_data = load_deployment('localhost', 'ElectionBlueprint')
        blueprint_address = blueprint_data['address']
        print_info(f"Found Election Blueprint deployment: {blueprint_address}")
    except FileNotFoundError:
        print_error("Election Blueprint not found in deployments.")
        print_error("Please deploy Election Blueprint first using:")
        print_error("  python scripts/deploy_blueprint.py")
        print_error("Or deploy all contracts using:")
        print_error("  python scripts/deploy_local.py")
        raise
    
    try:
        owner = factory_contract.functions.owner().call()
        if owner.lower() != deployer_address.lower():
            print_warning(f"Factory owner is {owner}, but using {deployer_address}")
            print_warning("This might fail if you're not the owner.")
    except Exception as e:
        print_warning(f"Could not check owner: {e}")
    
    print_info(f"Setting Election Blueprint to: {blueprint_address}")
    
    try:
        receipt = send_transaction(
            factory_contract,
            'setElectionBlueprint',
            [blueprint_address],
            account=None,
            w3=w3,
            from_address=deployer_address
        )
        
        if receipt and receipt.get('status') == 1:
            print_success(f"Election Blueprint set successfully!")
            print_info(f"Transaction hash: {receipt.get('transactionHash', 'N/A')}")
            
            verified_blueprint = factory_contract.functions.election_blueprint().call()
            if verified_blueprint.lower() == blueprint_address.lower():
                print_success(f"Verified: Blueprint is now set to {verified_blueprint}")
            else:
                print_warning(f"Warning: Blueprint verification failed. Expected {blueprint_address}, got {verified_blueprint}")
            
            return blueprint_address
        else:
            print_error(f"Transaction failed. Status: {receipt.get('status', 'unknown')}")
            raise Exception("Failed to set Election Blueprint")
    except Exception as e:
        print_error(f"Failed to set Election Blueprint: {e}")
        raise

if __name__ == "__main__":
    try:
        result = set_election_blueprint()
        print_success("\nElection Blueprint setup completed successfully!")
    except Exception as e:
        print_error(f"\nSetup Failed: {e}")
        sys.exit(1)

