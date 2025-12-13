import json
import logging
from pathlib import Path
from typing import Optional, Dict, Any

logger = logging.getLogger(__name__)

def load_contract_config() -> Dict[str, Any]:
    config_file = Path(__file__).parent.parent / "contracts_config.json"
    abi_dir = Path(__file__).parent.parent.parent / "abi"
    
    if not config_file.exists():
        logger.warning(f"Contract config file not found: {config_file}")
        return {}
    
    try:
        with open(config_file, 'r', encoding='utf-8') as f:
            config = json.load(f)
        contracts = config.get('contracts', {})
        
        result = {}
        for contract_name, contract_data in contracts.items():
            address = None
            if isinstance(contract_data, dict):
                address = contract_data.get("address")
            elif isinstance(contract_data, str):
                address = contract_data
            
            abi = []
            abi_file = abi_dir / f"{contract_name}.json"
            if abi_file.exists():
                try:
                    with open(abi_file, 'r', encoding='utf-8') as f:
                        abi = json.load(f)
                except Exception as e:
                    logger.warning(f"Failed to load ABI for {contract_name}: {e}")
            
            result[contract_name] = {
                "address": address,
                "abi": abi
            }
        
        return result
    except Exception as e:
        logger.error(f"Error loading contract config: {e}")
        return {}

def get_contract_address(contract_name: str) -> Optional[str]:
    contracts = load_contract_config()
    return contracts.get(contract_name)

def get_voting_token_address() -> Optional[str]:
    return get_contract_address('VotingToken')

def get_voter_registry_address() -> Optional[str]:
    return get_contract_address('VoterRegistry')

def get_election_factory_address() -> Optional[str]:
    return get_contract_address('ElectionFactory')

