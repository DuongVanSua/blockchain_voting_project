"""
Deploy VoterRegistry contract
"""
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from scripts.deploy_local import deploy_voter_registry

if __name__ == "__main__":
    print("🚀 Deploying VoterRegistry...")
    result = deploy_voter_registry()
    if result:
        print("✅ VoterRegistry deployed successfully!")
    else:
        print("❌ Deployment failed!")
        sys.exit(1)

