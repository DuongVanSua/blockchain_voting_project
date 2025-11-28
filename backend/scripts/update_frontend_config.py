#!/usr/bin/env python3
"""
Update Frontend Config with Deployed Contract Addresses
"""

import sys
import json
from pathlib import Path

sys.path.append(str(Path(__file__).parent.parent))

from scripts.utils.helpers import (
    load_deployment,
    get_network_config,
    print_header,
    print_success,
    print_info,
    print_error
)

def update_frontend_config():
    """Update frontend config with deployed addresses"""
    print_header("Updating Frontend Configuration")
    
    try:
        # Get network config
        config = get_network_config()
        network = config['network']
        
        # Load deployments
        try:
            voting_token = load_deployment(network, "VotingToken")
            voter_registry = load_deployment(network, "VoterRegistry")
            election_factory = load_deployment(network, "ElectionFactory")
        except FileNotFoundError as e:
            print_error(f"Deployment not found: {str(e)}")
            print_error("Please deploy contracts first using: python scripts/deploy_local.py")
            return False
        
        # Frontend config path
        frontend_config = Path(__file__).parent.parent.parent / "frontend" / "src" / "config" / "contracts.js"
        
        if not frontend_config.exists():
            print_error(f"Frontend config not found: {frontend_config}")
            return False
        
        # Read current config
        with open(frontend_config, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # Update addresses
        import re
        
        replacements = {
            'VotingToken': voting_token['address'],
            'VoterRegistry': voter_registry['address'],
            'ElectionFactory': election_factory['address'],
        }
        
        updated = False
        for contract_name, address in replacements.items():
            # Pattern: VotingToken: '0x...',
            # Use named groups to avoid issues with address containing numbers
            pattern = rf"({contract_name}:\s*')([^']+)(')"
            if re.search(pattern, content):
                # Use lambda function to avoid group reference issues
                def replace_address(match):
                    return f"{match.group(1)}{address}{match.group(3)}"
                new_content = re.sub(pattern, replace_address, content)
                if new_content != content:
                    content = new_content
                    updated = True
                    print_success(f"Updated {contract_name}: {address}")
        
        if updated:
            # Write updated config
            with open(frontend_config, 'w', encoding='utf-8') as f:
                f.write(content)
            
            print_success(f"\nFrontend config updated: {frontend_config}")
            print_info("\nContract Addresses:")
            for name, addr in replacements.items():
                print_info(f"  {name}: {addr}")
            
            return True
        else:
            print_info("No updates needed - addresses already match")
            return True
            
    except Exception as e:
        print_error(f"Failed to update frontend config: {str(e)}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    if update_frontend_config():
        print_success("\nConfiguration update complete!")
        sys.exit(0)
    else:
        print_error("\nConfiguration update failed!")
        sys.exit(1)

