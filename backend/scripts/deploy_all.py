#!/usr/bin/env python3
"""
Complete Deployment Script for Blockchain Voting System
Deploys all contracts and updates frontend/backend configuration
"""

import sys
import json
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from scripts.deploy_local import deploy_all_contracts_local
# Note: update_frontend_config removed - frontend config should be updated manually

def save_deployment_info(deployments, network="localhost"):
    """Save deployment information to JSON file"""
    deployment_dir = Path(__file__).parent.parent / "deployments" / network
    deployment_dir.mkdir(parents=True, exist_ok=True)
    
    summary = {
        "network": network,
        "deployments": {
            "VotingToken": {
                "address": deployments["VotingToken"]["address"],
                "abi": deployments["VotingToken"].get("abi", {}),
            },
            "VoterRegistry": {
                "address": deployments["VoterRegistry"]["address"],
                "abi": deployments["VoterRegistry"].get("abi", {}),
            },
            "ElectionFactory": {
                "address": deployments["ElectionFactory"]["address"],
                "abi": deployments["ElectionFactory"].get("abi", {}),
            },
        },
        "timestamp": str(Path(__file__).stat().st_mtime),
    }
    
    summary_file = deployment_dir / "deployment_summary.json"
    with open(summary_file, 'w') as f:
        json.dump(summary, f, indent=2)
    
    print(f"\n✅ Deployment summary saved to: {summary_file}")
    return summary

def update_backend_config(deployments):
    """Update backend configuration with contract addresses"""
    # Backend might need contract addresses for certain operations
    # For now, we'll save them in a config file
    config_file = Path(__file__).parent.parent / "api" / "contracts_config.json"
    
    config = {
        "contracts": {
            "VotingToken": deployments["VotingToken"]["address"],
            "VoterRegistry": deployments["VoterRegistry"]["address"],
            "ElectionFactory": deployments["ElectionFactory"]["address"],
        },
        "network": {
            "name": "localhost",
            "rpc_url": "http://127.0.0.1:8545",
            "chain_id": 1337,
        }
    }
    
    with open(config_file, 'w') as f:
        json.dump(config, f, indent=2)
    
    print(f"✅ Backend config updated: {config_file}")
    return True

def main():
    """Main deployment function"""
    print("=" * 60)
    print("🚀 Blockchain Voting System - Complete Deployment")
    print("=" * 60)
    
    try:
        # Step 1: Deploy contracts
        print("\n📦 Step 1: Deploying Smart Contracts...")
        print("-" * 60)
        deployments = deploy_all_contracts_local()
        
        if not deployments:
            print("❌ Deployment failed!")
            sys.exit(1)
        
        # Step 2: Save deployment info
        print("\n💾 Step 2: Saving Deployment Information...")
        print("-" * 60)
        save_deployment_info(deployments)
        
        # Step 3: Update backend config
        print("\n⚙️  Step 3: Updating Backend Configuration...")
        print("-" * 60)
        update_backend_config(deployments)
        
        # Step 4: Update frontend config
        print("\n🎨 Step 4: Updating Frontend Configuration...")
        print("-" * 60)
        print("⚠️  Frontend config update skipped - please update manually")
        # Note: update_frontend_config function removed
        # Frontend config should be updated manually after deployment
        
        # Final summary
        print("\n" + "=" * 60)
        print("✅ DEPLOYMENT COMPLETED SUCCESSFULLY!")
        print("=" * 60)
        print("\n📋 Contract Addresses:")
        print(f"   VotingToken:    {deployments['VotingToken']['address']}")
        print(f"   VoterRegistry:  {deployments['VoterRegistry']['address']}")
        print(f"   ElectionFactory: {deployments['ElectionFactory']['address']}")
        print("\n📝 Next Steps:")
        print("   1. Verify contracts are deployed correctly")
        print("   2. Start backend server: cd backend && python -m uvicorn api.main:app --reload")
        print("   3. Start frontend: cd frontend && npm run dev")
        print("   4. Connect MetaMask to localhost:8545 (Chain ID: 1337)")
        print("\n" + "=" * 60)
        
        return True
        
    except Exception as e:
        print(f"\n❌ Deployment failed with error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    main()

