import json
import sys
from pathlib import Path

def get_project_root():
    current = Path(__file__).resolve()
    return current.parent.parent.parent

def show_deployment_info():
    root = get_project_root()
    deployments_dir = root / "deployments" / "localhost"
    
    if not deployments_dir.exists():
        print("❌ Deployments directory not found!")
        print(f"   Expected: {deployments_dir}")
        return
    
    print("\n" + "=" * 80)
    print("BLOCKCHAIN VOTING SYSTEM - DEPLOYMENT INFORMATION".center(80))
    print("=" * 80 + "\n")
    
    contracts = ["VotingToken", "VoterRegistry", "ElectionFactory"]
    
    for contract_name in contracts:
        deployment_file = deployments_dir / f"{contract_name}.json"
        
        if not deployment_file.exists():
            print(f"⚠️  {contract_name}: Not deployed")
            continue
        
        try:
            with open(deployment_file, 'r', encoding='utf-8') as f:
                data = json.load(f)
            
            print(f"📄 {contract_name}")
            print(f"   Address: {data.get('address', 'N/A')}")
            print(f"   TX Hash: {data.get('tx_hash', 'N/A')}")
            
            if data.get('tx_hash'):
                print(f"   View on Ganache: http://localhost:8545 (if Ganache UI is running)")
            
            print()
        except Exception as e:
            print(f"❌ Error reading {contract_name}: {e}\n")
    
    config_file = root / "api" / "contracts_config.json"
    if config_file.exists():
        print("📋 Backend Config:")
        try:
            with open(config_file, 'r', encoding='utf-8') as f:
                config = json.load(f)
            
            print(f"   Network: {config.get('network', {}).get('name', 'N/A')}")
            print(f"   RPC URL: {config.get('network', {}).get('rpc_url', 'N/A')}")
            print(f"   Chain ID: {config.get('network', {}).get('chain_id', 'N/A')}")
            print()
        except Exception as e:
            print(f"❌ Error reading config: {e}\n")
    
    frontend_config_file = root / "frontend" / "src" / "config" / "contracts.js"
    if frontend_config_file.exists():
        print("📋 Frontend Config:")
        print(f"   File: {frontend_config_file}")
        print(f"   Network: localhost (Chain ID: 1337)")
        print()
    
    print("=" * 80)
    print("ACCESS INFORMATION".center(80))
    print("=" * 80 + "\n")
    print("🌐 Frontend: http://localhost:5173")
    print("🔧 Backend:  http://localhost:8000")
    print("⛓️  Blockchain: http://localhost:8545 (Ganache)")
    print("📦 IPFS API: http://localhost:5001")
    print("🌍 IPFS Gateway: http://localhost:8080/ipfs")
    print("\n" + "=" * 80 + "\n")

if __name__ == "__main__":
    show_deployment_info()

