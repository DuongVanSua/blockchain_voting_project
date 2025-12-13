import logging
from typing import Dict, Any, Optional
from web3 import Web3
from api.config import settings
from api.utils.contract_loader import load_contract_config

logger = logging.getLogger(__name__)

def get_web3() -> Optional[Web3]:
    try:
        w3 = Web3(Web3.HTTPProvider(settings.BLOCKCHAIN_RPC_URL))
        if not w3.is_connected():
            logger.warning("Blockchain not connected")
            return None
        return w3
    except Exception as e:
        logger.error(f"Error connecting to blockchain: {e}")
        return None

def get_election_contract(contract_address: str) -> Optional[Any]:
    try:
        w3 = get_web3()
        if not w3:
            return None
        
        contract_config = load_contract_config()
        if not contract_config or "Election" not in contract_config:
            logger.warning("Election contract config not found")
            return None
        
        abi = contract_config["Election"].get("abi", [])
        if not abi:
            logger.warning("Election ABI not found")
            return None
        
        contract = w3.eth.contract(address=contract_address, abi=abi)
        return contract
    except Exception as e:
        logger.error(f"Error getting election contract: {e}")
        return None

def get_system_account(db: Optional[Session] = None) -> Optional[Any]:
    try:
        admin_private_key = settings.ADMIN_WALLET_PRIVATE_KEY
        if not admin_private_key:
            logger.warning("ADMIN_WALLET_PRIVATE_KEY not configured")
            return None
        
        normalized_key = admin_private_key.strip()
        if not normalized_key.startswith('0x'):
            normalized_key = '0x' + normalized_key
        
        w3 = get_web3()
        if not w3:
            return None
        
        account = w3.eth.account.from_key(normalized_key)
        logger.info(f"Using admin wallet: {account.address}")
        return account
    except Exception as e:
        logger.error(f"Error getting admin account: {e}")
        return None

def pause_election_on_blockchain(contract_address: str, db: Optional[Session] = None) -> Dict[str, Any]:
    try:
        contract = get_election_contract(contract_address)
        if not contract:
            return {"success": False, "error": "Contract not found or not connected"}
        
        account = get_system_account(db)
        if not account:
            return {"success": False, "error": "System account not found"}
        
        w3 = get_web3()
        nonce = w3.eth.get_transaction_count(account.address)
        gas_price = w3.eth.gas_price
        
        transaction = contract.functions.pauseElection().build_transaction({
            'from': account.address,
            'nonce': nonce,
            'gas': 200000,
            'gasPrice': gas_price,
        })
        
        signed_txn = w3.eth.account.sign_transaction(transaction, account.key)
        tx_hash = w3.eth.send_raw_transaction(signed_txn.rawTransaction)
        receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
        
        return {
            "success": True,
            "transactionHash": receipt.transactionHash.hex(),
            "blockNumber": receipt.blockNumber
        }
    except Exception as e:
        logger.error(f"Error pausing election on blockchain: {e}", exc_info=True)
        return {"success": False, "error": str(e)}

def resume_election_on_blockchain(contract_address: str, db: Optional[Session] = None) -> Dict[str, Any]:
    try:
        contract = get_election_contract(contract_address)
        if not contract:
            return {"success": False, "error": "Contract not found or not connected"}
        
        account = get_system_account(db)
        if not account:
            return {"success": False, "error": "System account not found"}
        
        w3 = get_web3()
        nonce = w3.eth.get_transaction_count(account.address)
        gas_price = w3.eth.gas_price
        
        transaction = contract.functions.resumeElection().build_transaction({
            'from': account.address,
            'nonce': nonce,
            'gas': 200000,
            'gasPrice': gas_price,
        })
        
        signed_txn = w3.eth.account.sign_transaction(transaction, account.key)
        tx_hash = w3.eth.send_raw_transaction(signed_txn.rawTransaction)
        receipt = w3.eth.wait_for_transaction_receipt(tx_hash)
        
        return {
            "success": True,
            "transactionHash": receipt.transactionHash.hex(),
            "blockNumber": receipt.blockNumber
        }
    except Exception as e:
        logger.error(f"Error resuming election on blockchain: {e}", exc_info=True)
        return {"success": False, "error": str(e)}

