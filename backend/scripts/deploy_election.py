import sys
import argparse
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from scripts.utils.helpers import (
    get_account,
    get_contract,
    send_transaction,
    load_deployment,
    get_network_config
)

def deploy_election(title, start_time, end_time, description="Default Description", election_type="LOCAL"):
    account = get_account()
    config = get_network_config()
    network = config['network']
    
    try:
        factory_data = load_deployment(network, 'ElectionFactory')
        factory_address = factory_data['address']
    except FileNotFoundError:
        print("ElectionFactory not deployed. Please deploy contracts first.")
        return None
    
    factory = get_contract('ElectionFactory', factory_address)
    
    print(f"Creating election: {title}")
    print(f"Start: {start_time}")
    print(f"End: {end_time}")
    
    receipt_data = send_transaction(
        factory,
        "createElection",
        [
            title,
            description,
            election_type,
            start_time,
            end_time,
            True 
        ],
        account=account
    )
    
    if receipt_data['status'] == 1:
        print(f"Election creation transaction confirmed: {receipt_data['tx_hash']}")
        
        # Lưu ý: Để lấy địa chỉ Election mới tạo chính xác, 
        # cần decode event logs từ receipt. 
        # Trong phạm vi script đơn giản này, chúng ta giả định thành công.
        return True
    else:
        print("Election creation failed.")
        return None

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description='Deploy a new election')
    parser.add_argument('--title', required=True, help='Election title')
    parser.add_argument('--start', type=int, default=int(time.time()) + 60, help='Start timestamp')
    parser.add_argument('--end', type=int, default=int(time.time()) + 86400, help='End timestamp')
    
    args = parser.parse_args()
    
    deploy_election(args.title, args.start, args.end)