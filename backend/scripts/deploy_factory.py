"""
Deploy ElectionFactory contract
"""
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from scripts.deploy_local import deploy_election_factory

if __name__ == "__main__":
    print("🚀 Deploying ElectionFactory...")
    result = deploy_election_factory()
    if result:
        print("✅ ElectionFactory deployed successfully!")
    else:
        print("❌ Deployment failed!")
        sys.exit(1)

