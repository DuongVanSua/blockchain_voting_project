"""
Deploy a new election contract
"""
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from scripts.utils.helpers import get_account, get_contract
from scripts.deploy_local import get_deployed_addresses

def deploy_election(title, start_time, end_time, candidates):
    """
    Deploy a new election contract
    
    Args:
        title: Election title
        start_time: Start timestamp
        end_time: End timestamp
        candidates: List of candidate addresses
    """
    account = get_account()
    addresses = get_deployed_addresses()
    
    factory_address = addresses.get('ElectionFactory')
    if not factory_address:
        print("❌ ElectionFactory not deployed. Please deploy contracts first.")
        return None
    
    factory = get_contract('ElectionFactory', factory_address)
    
    print(f"📝 Creating election: {title}")
    print(f"   Start: {start_time}")
    print(f"   End: {end_time}")
    print(f"   Candidates: {len(candidates)}")
    
    # Call factory to create election
    tx = factory.createElection(
        title,
        start_time,
        end_time,
        candidates,
        {'from': account}
    )
    tx.wait(1)
    
    # Get election address from event
    election_address = tx.events['ElectionCreated']['electionAddress']
    print(f"✅ Election deployed at: {election_address}")
    
    return election_address

if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description='Deploy a new election')
    parser.add_argument('--title', required=True, help='Election title')
    parser.add_argument('--start', type=int, required=True, help='Start timestamp')
    parser.add_argument('--end', type=int, required=True, help='End timestamp')
    parser.add_argument('--candidates', nargs='+', required=True, help='Candidate addresses')
    
    args = parser.parse_args()
    
    deploy_election(args.title, args.start, args.end, args.candidates)

