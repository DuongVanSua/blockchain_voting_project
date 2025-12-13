import sys
import json
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from scripts.utils.helpers import load_deployment

def sync_backend_config():
    print("=" * 60)
    print("Syncing Backend Contract Config")
    print("=" * 60)
    
    try:
        token_data = load_deployment('localhost', 'VotingToken')
        registry_data = load_deployment('localhost', 'VoterRegistry')
        factory_data = load_deployment('localhost', 'ElectionFactory')
        
        config = {
            "contracts": {
                "VotingToken": token_data['address'],
                "VoterRegistry": registry_data['address'],
                "ElectionFactory": factory_data['address']
            },
            "network": {
                "name": "localhost",
                "rpc_url": "http://127.0.0.1:8545",
                "chain_id": 1337
            }
        }
        
        config_file = Path(__file__).parent.parent / "api" / "contracts_config.json"
        with open(config_file, 'w', encoding='utf-8') as f:
            json.dump(config, f, indent=2)
        
        print(f"[OK] Backend config updated: {config_file}")
        print(f"  VotingToken:    {token_data['address']}")
        print(f"  VoterRegistry:  {registry_data['address']}")
        print(f"  ElectionFactory: {factory_data['address']}")
        
    except Exception as e:
        print(f"[ERROR] Failed to sync backend config: {e}")
        return False
    
    return True

def sync_frontend_config():
    print("\n" + "=" * 60)
    print("Syncing Frontend Contract Config")
    print("=" * 60)
    
    try:
        token_data = load_deployment('localhost', 'VotingToken')
        registry_data = load_deployment('localhost', 'VoterRegistry')
        factory_data = load_deployment('localhost', 'ElectionFactory')
        
        frontend_config_file = Path(__file__).parent.parent.parent / "frontend" / "src" / "config" / "contracts.js"
        
        if not frontend_config_file.exists():
            print(f"[WARNING] Frontend config file not found: {frontend_config_file}")
            return False
        
        with open(frontend_config_file, 'r', encoding='utf-8') as f:
            content = f.read()
        
        content = content.replace(
            "VotingToken: '0x",
            f"VotingToken: '{token_data['address']}"
        )
        content = content.replace(
            "VoterRegistry: '0x",
            f"VoterRegistry: '{registry_data['address']}"
        )
        content = content.replace(
            "ElectionFactory: '0x",
            f"ElectionFactory: '{factory_data['address']}"
        )
        
        old_token = content.split("VotingToken: '")[1].split("'")[0] if "VotingToken: '" in content else None
        old_registry = content.split("VoterRegistry: '")[1].split("'")[0] if "VoterRegistry: '" in content else None
        old_factory = content.split("ElectionFactory: '")[1].split("'")[0] if "ElectionFactory: '" in content else None
        
        if old_token and old_token != token_data['address']:
            content = content.replace(f"VotingToken: '{old_token}'", f"VotingToken: '{token_data['address']}'")
        if old_registry and old_registry != registry_data['address']:
            content = content.replace(f"VoterRegistry: '{old_registry}'", f"VoterRegistry: '{registry_data['address']}'")
        if old_factory and old_factory != factory_data['address']:
            content = content.replace(f"ElectionFactory: '{old_factory}'", f"ElectionFactory: '{factory_data['address']}'")
        
        with open(frontend_config_file, 'w', encoding='utf-8') as f:
            f.write(content)
        
        print(f"[OK] Frontend config updated: {frontend_config_file}")
        print(f"  VotingToken:    {token_data['address']}")
        print(f"  VoterRegistry:  {registry_data['address']}")
        print(f"  ElectionFactory: {factory_data['address']}")
        
    except Exception as e:
        print(f"[ERROR] Failed to sync frontend config: {e}")
        import traceback
        traceback.print_exc()
        return False
    
    return True

def sync_abi_files():
    print("\n" + "=" * 60)
    print("Syncing ABI Files")
    print("=" * 60)
    
    try:
        token_data = load_deployment('localhost', 'VotingToken')
        registry_data = load_deployment('localhost', 'VoterRegistry')
        factory_data = load_deployment('localhost', 'ElectionFactory')
        
        backend_abi_dir = Path(__file__).parent.parent / "abi"
        frontend_abi_dir = Path(__file__).parent.parent.parent / "frontend" / "src" / "abi"
        
        contracts = [
            ('VotingToken', token_data),
            ('VoterRegistry', registry_data),
            ('ElectionFactory', factory_data)
        ]
        
        for contract_name, contract_data in contracts:
            abi = contract_data.get('abi', [])
            
            backend_abi_file = backend_abi_dir / f"{contract_name}.json"
            frontend_abi_file = frontend_abi_dir / f"{contract_name}.json"
            
            if backend_abi_file.exists():
                with open(backend_abi_file, 'w', encoding='utf-8') as f:
                    json.dump(abi, f, indent=2)
                print(f"[OK] Backend ABI updated: {contract_name}")
            
            if frontend_abi_file.exists():
                with open(frontend_abi_file, 'w', encoding='utf-8') as f:
                    json.dump(abi, f, indent=2)
                print(f"[OK] Frontend ABI updated: {contract_name}")
        
    except Exception as e:
        print(f"[ERROR] Failed to sync ABI files: {e}")
        import traceback
        traceback.print_exc()
        return False
    
    return True

def main():
    print("\n" + "=" * 60)
    print("Contract Configuration Sync")
    print("=" * 60)
    
    backend_ok = sync_backend_config()
    frontend_ok = sync_frontend_config()
    abi_ok = sync_abi_files()
    
    print("\n" + "=" * 60)
    print("Sync Summary")
    print("=" * 60)
    print(f"Backend Config:  {'[OK]' if backend_ok else '[FAILED]'}")
    print(f"Frontend Config: {'[OK]' if frontend_ok else '[FAILED]'}")
    print(f"ABI Files:       {'[OK]' if abi_ok else '[FAILED]'}")
    
    if backend_ok and frontend_ok and abi_ok:
        print("\n[SUCCESS] All configurations synced successfully!")
        return 0
    else:
        print("\n[WARNING] Some configurations failed to sync.")
        return 1

if __name__ == "__main__":
    exit(main())

