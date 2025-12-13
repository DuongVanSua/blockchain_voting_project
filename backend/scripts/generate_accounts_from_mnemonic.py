"""
Script to generate accounts from a mnemonic phrase.
This helps ensure consistent accounts across Ganache restarts.
"""
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).parent.parent))

try:
    from mnemonic import Mnemonic
    from eth_account import Account
    from eth_account.hdaccount import seed_from_mnemonic
except ImportError:
    print("Installing required packages...")
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "mnemonic", "eth-account"])
    from mnemonic import Mnemonic
    from eth_account import Account
    from eth_account.hdaccount import seed_from_mnemonic

def generate_accounts_from_mnemonic(mnemonic_phrase: str, count: int = 10):
    """Generate accounts from a mnemonic phrase."""
    print(f"\n{'='*60}")
    print(f"Generating {count} accounts from mnemonic")
    print(f"{'='*60}\n")
    
    print(f"Mnemonic: {mnemonic_phrase}\n")
    
    # Enable HD wallet features
    Account.enable_unaudited_hdwallet_features()
    
    accounts = []
    for i in range(count):
        # Standard BIP44 path: m/44'/60'/0'/0/{index}
        account_path = f"m/44'/60'/0'/0/{i}"
        account = Account.from_mnemonic(mnemonic_phrase, account_path=account_path)
        
        accounts.append({
            'index': i,
            'address': account.address,
            'private_key': account.key.hex()
        })
        
        print(f"Account {i}:")
        print(f"  Address:    {account.address}")
        print(f"  Private Key: {account.key.hex()}")
        print()
    
    return accounts

if __name__ == "__main__":
    # Default mnemonic used by Hardhat (and recommended for development)
    # This ensures consistent accounts across different tools
    DEFAULT_MNEMONIC = "test test test test test test test test test test test junk"
    
    import argparse
    parser = argparse.ArgumentParser(description='Generate accounts from mnemonic')
    parser.add_argument('--mnemonic', type=str, default=DEFAULT_MNEMONIC,
                       help='Mnemonic phrase (default: Hardhat default)')
    parser.add_argument('--count', type=int, default=10,
                       help='Number of accounts to generate (default: 10)')
    
    args = parser.parse_args()
    
    accounts = generate_accounts_from_mnemonic(args.mnemonic, args.count)
    
    print(f"\n{'='*60}")
    print("Configuration for backend/api/config.py:")
    print(f"{'='*60}")
    print(f"ADMIN_WALLET_PRIVATE_KEY: str = \"{accounts[0]['private_key']}\"")
    print(f"ADMIN_WALLET_ADDRESS: str = \"{accounts[0]['address']}\"")
    print()
    
    print(f"\n{'='*60}")
    print("Configuration for frontend:")
    print(f"{'='*60}")
    print(f"const ADMIN_WALLET_ADDRESS = '{accounts[0]['address']}';")
    print(f"const ADMIN_PRIVATE_KEY = '{accounts[0]['private_key']}';")
    print()

