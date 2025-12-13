import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

from scripts.utils.helpers import (
    get_web3,
    get_contract,
    load_deployment,
    call_function,
    send_transaction,
    print_header,
    print_success,
    print_info,
    print_error,
)

def test_voting_token():
    print_header("Testing VotingToken")
    try:
        w3 = get_web3()
        token_data = load_deployment('localhost', 'VotingToken')
        token = get_contract('VotingToken', token_data['address'], w3)
        
        print_info(f"Token Address: {token.address}")
        print_info(f"Name: {call_function(token, 'name')}")
        print_info(f"Symbol: {call_function(token, 'symbol')}")
        print_info(f"Decimals: {call_function(token, 'decimals')}")
        print_info(f"Total Supply: {call_function(token, 'totalSupply')}")
        
        accounts = w3.eth.accounts
        owner = accounts[0]
        voter = accounts[1]
        
        print_info(f"\nTesting mint to {voter}...")
        amount = w3.to_wei(100, 'ether')
        receipt = send_transaction(
            token,
            'mint',
            [voter, amount],
            account=None,
            w3=w3,
            from_address=owner
        )
        
        if receipt['status'] == 1:
            balance = call_function(token, 'balanceOf', [voter])
            print_success(f"Mint successful! Balance: {w3.from_wei(balance, 'ether')} VOTE")
        else:
            print_error("Mint failed!")
            
    except Exception as e:
        print_error(f"Error: {e}")
        import traceback
        traceback.print_exc()

def test_voter_registry():
    print_header("Testing VoterRegistry")
    try:
        w3 = get_web3()
        registry_data = load_deployment('localhost', 'VoterRegistry')
        registry = get_contract('VoterRegistry', registry_data['address'], w3)
        
        print_info(f"Registry Address: {registry.address}")
        print_info(f"Owner: {call_function(registry, 'owner')}")
        print_info(f"Min Voting Age: {call_function(registry, 'min_voting_age')}")
        print_info(f"Total Voters: {call_function(registry, 'total_voters')}")
        
        accounts = w3.eth.accounts
        owner = accounts[0]
        voter = accounts[2]
        
        print_info(f"\nTesting register voter {voter}...")
        kyc_hash = w3.keccak(text="test_kyc_data")
        try:
            receipt = send_transaction(
                registry,
                'registerVoter',
                ['VOTER001', 'Test Voter', 25, kyc_hash],
                account=None,
                w3=w3,
                from_address=voter,
                gas_limit=500000
            )
            
            if receipt['status'] == 1:
                print_success("Register successful!")
                print_info(f"Total Voters: {call_function(registry, 'total_voters')}")
                
                print_info(f"\nTesting approve voter...")
                receipt = send_transaction(
                    registry,
                    'approveVoter',
                    [voter],
                    account=None,
                    w3=w3,
                    from_address=owner,
                    gas_limit=200000
                )
                
                if receipt['status'] == 1:
                    is_eligible = call_function(registry, 'isVoterEligible', [voter])
                    print_success(f"Approve successful! Is Eligible: {is_eligible}")
                else:
                    print_error("Approve failed!")
            else:
                print_error("Register failed!")
        except Exception as e:
            error_str = str(e)
            if 'invalid opcode' in error_str.lower():
                print_error("Register failed: Invalid opcode (similar to Election Blueprint issue)")
                print_info("This may be due to Ganache limitations with complex contracts")
            else:
                print_error(f"Register error: {e}")
            
    except Exception as e:
        print_error(f"Error: {e}")
        import traceback
        traceback.print_exc()

def test_election_factory():
    print_header("Testing ElectionFactory")
    try:
        w3 = get_web3()
        factory_data = load_deployment('localhost', 'ElectionFactory')
        factory = get_contract('ElectionFactory', factory_data['address'], w3)
        
        print_info(f"Factory Address: {factory.address}")
        print_info(f"Owner: {call_function(factory, 'owner')}")
        print_info(f"Voter Registry: {call_function(factory, 'voter_registry')}")
        print_info(f"Voting Token: {call_function(factory, 'voting_token')}")
        print_info(f"Total Elections: {call_function(factory, 'total_elections')}")
        
        blueprint = call_function(factory, 'election_blueprint')
        if blueprint == '0x0000000000000000000000000000000000000000':
            print_error("Election Blueprint not set!")
        else:
            print_success(f"Election Blueprint: {blueprint}")
            
    except Exception as e:
        print_error(f"Error: {e}")
        import traceback
        traceback.print_exc()

def main():
    print_header("Testing Deployed Contracts")
    
    test_voting_token()
    print("\n")
    test_voter_registry()
    print("\n")
    test_election_factory()
    
    print_header("Testing Complete")

if __name__ == "__main__":
    main()

