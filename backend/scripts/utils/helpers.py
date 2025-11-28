"""
Helper functions for blockchain interactions
Compatible with Vyper 0.4.3 and Web3.py 7.x
"""

import json
import os
import subprocess
import sys
from pathlib import Path
from typing import Dict, Any, Optional, Union
from eth_account import Account
from web3 import Web3
from eth_typing import Address
import time

# ANSI color codes for terminal output
class Colors:
    HEADER = '\033[95m'
    OKBLUE = '\033[94m'
    OKCYAN = '\033[96m'
    OKGREEN = '\033[92m'
    WARNING = '\033[93m'
    FAIL = '\033[91m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'
    UNDERLINE = '\033[4m'

def print_success(message: str):
    """Print success message in green"""
    try:
        print(f"{Colors.OKGREEN}[OK] {message}{Colors.ENDC}")
    except UnicodeEncodeError:
        # Fallback for Windows console
        print(f"[OK] {message}")

def print_error(message: str):
    """Print error message in red"""
    try:
        print(f"{Colors.FAIL}[ERROR] {message}{Colors.ENDC}")
    except UnicodeEncodeError:
        # Fallback for Windows console
        print(f"[ERROR] {message}")

def print_info(message: str):
    """Print info message in cyan"""
    try:
        print(f"{Colors.OKCYAN}[INFO] {message}{Colors.ENDC}")
    except UnicodeEncodeError:
        # Fallback for Windows console
        print(f"[INFO] {message}")

def print_warning(message: str):
    """Print warning message in yellow"""
    try:
        print(f"{Colors.WARNING}[WARNING] {message}{Colors.ENDC}")
    except UnicodeEncodeError:
        # Fallback for Windows console
        print(f"[WARNING] {message}")

def print_header(message: str):
    """Print header message"""
    print(f"\n{Colors.HEADER}{Colors.BOLD}{'=' * 60}")
    print(f"{message.center(60)}")
    print(f"{'=' * 60}{Colors.ENDC}\n")

def get_project_root() -> Path:
    """Get the project root directory"""
    current = Path(__file__).resolve()
    # Go up from scripts/utils/helpers.py to backend
    # helpers.py -> utils -> scripts -> backend
    return current.parent.parent.parent

def get_contract_path(contract_name: str) -> Path:
    """Get the path to a contract file"""
    root = get_project_root()
    return root / "contracts" / f"{contract_name}.vy"

def get_abi_path(contract_name: str) -> Path:
    """Get the path to a contract ABI file"""
    root = get_project_root()
    return root / "abi" / f"{contract_name}.json"

def get_deployments_path(network: str) -> Path:
    """Get the deployments directory for a network"""
    root = get_project_root()
    deployments_dir = root / "deployments" / network
    deployments_dir.mkdir(parents=True, exist_ok=True)
    return deployments_dir

def get_network_config() -> Dict[str, Any]:
    """Get network configuration from environment variables"""
    from dotenv import load_dotenv
    
    # Load .env from project root
    root = get_project_root()
    env_path = root / ".env"
    load_dotenv(dotenv_path=env_path)
    
    network = os.getenv("NETWORK", "localhost")
    
    configs = {
        "localhost": {
            "rpc_url": os.getenv("LOCAL_RPC_URL", "http://127.0.0.1:8545"),
            "chain_id": 1337,
            "explorer_url": None,
            "gas_price": None
        },
        "sepolia": {
            "rpc_url": os.getenv("SEPOLIA_RPC_URL"),
            "chain_id": 11155111,
            "explorer_url": "https://sepolia.etherscan.io",
            "gas_price": "auto"
        },
        "goerli": {
            "rpc_url": os.getenv("GOERLI_RPC_URL"),
            "chain_id": 5,
            "explorer_url": "https://goerli.etherscan.io",
            "gas_price": "auto"
        },
        "mainnet": {
            "rpc_url": os.getenv("MAINNET_RPC_URL"),
            "chain_id": 1,
            "explorer_url": "https://etherscan.io",
            "gas_price": "auto"
        }
    }
    
    config = configs.get(network, configs["localhost"])
    config["network"] = network
    
    return config

def get_account(private_key: Optional[str] = None) -> Account:
    """
    Get an account for transactions
    
    Args:
        private_key: Private key (if None, uses env variable)
    
    Returns:
        Account object
    """
    if private_key is None:
        from dotenv import load_dotenv
        root = get_project_root()
        env_path = root / ".env"
        load_dotenv(dotenv_path=env_path)
        private_key = os.getenv("PRIVATE_KEY")
    
    if not private_key:
        raise ValueError("Private key not found. Set PRIVATE_KEY in .env file")
    
    # Remove 0x prefix if present
    if private_key.startswith("0x"):
        private_key = private_key[2:]
    
    try:
        account = Account.from_key(private_key)
        return account
    except Exception as e:
        raise ValueError(f"Invalid private key: {str(e)}")

def get_web3() -> Web3:
    """Get Web3 instance connected to the configured network"""
    config = get_network_config()
    
    # Create Web3 instance
    w3 = Web3(Web3.HTTPProvider(config["rpc_url"]))
    
    # Check connection
    if not w3.is_connected():
        raise ConnectionError(
            f"Failed to connect to {config['network']} at {config['rpc_url']}\n"
            f"Make sure your blockchain node is running (e.g., Ganache)"
        )
    
    # Add POA middleware for testnets (Web3.py 7.x compatible)
    if config['network'] in ['sepolia', 'goerli']:
        try:
            # Try Web3.py 7.x style
            from web3.middleware import ExtraDataToPOAMiddleware
            w3.middleware_onion.inject(ExtraDataToPOAMiddleware, layer=0)
        except ImportError:
            try:
                # Fallback to Web3.py 6.x style
                from web3.middleware import geth_poa_middleware
                w3.middleware_onion.inject(geth_poa_middleware, layer=0)
            except:
                pass  # Skip if middleware not available
    
    print_success(f"Connected to {config['network']} network")
    return w3

def compile_contract(contract_name: str) -> Dict[str, Any]:
    """
    Compile a Vyper contract using CLI command
    
    Args:
        contract_name: Name of the contract (without .vy extension)
    
    Returns:
        Dictionary with ABI and bytecode
    """
    contract_path = get_contract_path(contract_name)
    
    if not contract_path.exists():
        raise FileNotFoundError(f"Contract not found: {contract_path}")
    
    print_info(f"Compiling {contract_name}.vy...")
    
    try:
        # Compile using vyper CLI for ABI
        abi_result = subprocess.run(
            [sys.executable, '-m', 'vyper', '-f', 'abi', str(contract_path)],
            capture_output=True,
            text=True,
            check=True
        )
        
        if not abi_result.stdout.strip():
            raise Exception("Vyper returned empty ABI")
        
        abi = json.loads(abi_result.stdout)
        
        # Compile for bytecode
        bytecode_result = subprocess.run(
            [sys.executable, '-m', 'vyper', '-f', 'bytecode', str(contract_path)],
            capture_output=True,
            text=True,
            check=True
        )
        
        if not bytecode_result.stdout.strip():
            raise Exception("Vyper returned empty bytecode")
        
        bytecode = bytecode_result.stdout.strip()
        
        # Add 0x prefix if not present
        if not bytecode.startswith('0x'):
            bytecode = '0x' + bytecode
        
        # Save ABI
        abi_path = get_abi_path(contract_name)
        abi_path.parent.mkdir(parents=True, exist_ok=True)
        
        with open(abi_path, 'w', encoding='utf-8') as f:
            json.dump(abi, f, indent=2)
        
        print_success(f"Compiled {contract_name} successfully")
        
        return {
            'abi': abi,
            'bytecode': bytecode
        }
    
    except subprocess.CalledProcessError as e:
        error_msg = e.stderr if e.stderr else str(e)
        print_error(f"Compilation failed: {error_msg}")
        raise Exception(f"Vyper compilation error: {error_msg}")
    
    except json.JSONDecodeError as e:
        print_error(f"Failed to parse ABI JSON: {str(e)}")
        print_error(f"Vyper output: {abi_result.stdout}")
        raise
    
    except Exception as e:
        print_error(f"Compilation failed: {str(e)}")
        raise

def deploy_contract(
    contract_name: str,
    constructor_args: list = None,
    account: Account = None,
    w3: Web3 = None,
    gas_limit: int = 5000000,
    from_address: str = None
) -> Dict[str, Any]:
    """
    Deploy a contract
    
    Args:
        contract_name: Name of the contract
        constructor_args: Constructor arguments
        account: Account to deploy from
        w3: Web3 instance
        gas_limit: Gas limit for deployment
    
    Returns:
        Dictionary with contract address and transaction hash
    """
    if w3 is None:
        w3 = get_web3()
    
    if account is None:
        account = get_account()
    
    # Use from_address if provided (for Ganache)
    deployer_address = from_address if from_address else account.address
    
    # Compile contract
    compiled = compile_contract(contract_name)
    
    # Create contract instance
    Contract = w3.eth.contract(
        abi=compiled['abi'],
        bytecode=compiled['bytecode']
    )
    
    # Prepare constructor arguments
    if constructor_args is None:
        constructor_args = []
    
    print_info(f"Deploying {contract_name}...")
    print_info(f"From: {deployer_address}")
    
    try:
        # Get nonce
        nonce = w3.eth.get_transaction_count(deployer_address)
        
        # Get gas price
        gas_price = w3.eth.gas_price
        
        # Build transaction
        construct_txn = Contract.constructor(*constructor_args).build_transaction({
            'from': deployer_address,
            'nonce': nonce,
            'gas': gas_limit,
            'gasPrice': gas_price,
            'chainId': w3.eth.chain_id
        })
        
        # For Ganache, we can send unsigned transactions
        # For other networks, sign the transaction
        if from_address and from_address != account.address:
            # Ganache mode - send unsigned transaction
            tx_hash = w3.eth.send_transaction(construct_txn)
        else:
            # Normal mode - sign and send
            signed_txn = account.sign_transaction(construct_txn)
            tx_hash = w3.eth.send_raw_transaction(signed_txn.raw_transaction)
        print_info(f"Transaction hash: {tx_hash.hex()}")
        
        # Wait for transaction receipt
        print_info("Waiting for transaction confirmation...")
        tx_receipt = w3.eth.wait_for_transaction_receipt(tx_hash, timeout=300)
        
        if tx_receipt['status'] == 1:
            contract_address = tx_receipt['contractAddress']
            print_success(f"{contract_name} deployed at: {contract_address}")
            
            # Save deployment info
            config = get_network_config()
            save_deployment(
                config['network'],
                contract_name,
                contract_address,
                tx_hash.hex(),
                compiled['abi']
            )
            
            return {
                'address': contract_address,
                'tx_hash': tx_hash.hex(),
                'abi': compiled['abi'],
                'receipt': tx_receipt
            }
        else:
            raise Exception(f"Deployment failed. Transaction status: {tx_receipt['status']}")
    
    except Exception as e:
        print_error(f"Deployment error: {str(e)}")
        raise

def get_contract(contract_name: str, address: str, w3: Web3 = None):
    """
    Get a contract instance
    
    Args:
        contract_name: Name of the contract
        address: Contract address
        w3: Web3 instance
    
    Returns:
        Contract instance
    """
    if w3 is None:
        w3 = get_web3()
    
    # Convert address to checksum format
    address = w3.to_checksum_address(address)
    
    # Load ABI
    abi_path = get_abi_path(contract_name)
    
    if not abi_path.exists():
        print_warning(f"ABI not found at {abi_path}, compiling...")
        compiled = compile_contract(contract_name)
        abi = compiled['abi']
    else:
        with open(abi_path, 'r', encoding='utf-8') as f:
            abi = json.load(f)
    
    contract = w3.eth.contract(address=address, abi=abi)
    return contract

def wait_for_transaction(tx_hash: Union[str, bytes], w3: Web3 = None, timeout: int = 300):
    """
    Wait for a transaction to be mined
    
    Args:
        tx_hash: Transaction hash
        w3: Web3 instance
        timeout: Timeout in seconds
    
    Returns:
        Transaction receipt
    """
    if w3 is None:
        w3 = get_web3()
    
    # Convert string to bytes if needed
    if isinstance(tx_hash, str):
        if tx_hash.startswith('0x'):
            tx_hash = bytes.fromhex(tx_hash[2:])
        else:
            tx_hash = bytes.fromhex(tx_hash)
    
    print_info(f"Waiting for transaction...")
    receipt = w3.eth.wait_for_transaction_receipt(tx_hash, timeout=timeout)
    
    if receipt['status'] == 1:
        print_success("Transaction successful")
    else:
        print_error("Transaction failed")
    
    return receipt

def save_deployment(
    network: str,
    contract_name: str,
    address: str,
    tx_hash: str,
    abi: list
):
    """
    Save deployment information
    
    Args:
        network: Network name
        contract_name: Contract name
        address: Contract address
        tx_hash: Deployment transaction hash
        abi: Contract ABI
    """
    deployments_dir = get_deployments_path(network)
    
    deployment_info = {
        'address': address,
        'tx_hash': tx_hash,
        'abi': abi,
        'timestamp': int(time.time()),
        'network': network
    }
    
    deployment_file = deployments_dir / f"{contract_name}.json"
    
    with open(deployment_file, 'w', encoding='utf-8') as f:
        json.dump(deployment_info, f, indent=2)
    
    # Update chain ID file
    chain_id_file = deployments_dir / ".chainId"
    config = get_network_config()
    with open(chain_id_file, 'w', encoding='utf-8') as f:
        f.write(str(config['chain_id']))
    
    print_success(f"Deployment info saved to {deployment_file}")

def load_deployment(network: str, contract_name: str) -> Dict[str, Any]:
    """
    Load deployment information
    
    Args:
        network: Network name
        contract_name: Contract name
    
    Returns:
        Deployment information dictionary
    """
    deployments_dir = get_deployments_path(network)
    deployment_file = deployments_dir / f"{contract_name}.json"
    
    if not deployment_file.exists():
        raise FileNotFoundError(
            f"Deployment info not found: {deployment_file}\n"
            f"Please deploy {contract_name} to {network} first."
        )
    
    with open(deployment_file, 'r', encoding='utf-8') as f:
        deployment_info = json.load(f)
    
    return deployment_info

def send_transaction(
    contract,
    function_name: str,
    args: list = None,
    account: Account = None,
    w3: Web3 = None,
    value: int = 0,
    gas_limit: int = 500000
) -> Dict[str, Any]:
    """
    Send a transaction to a contract function
    
    Args:
        contract: Contract instance
        function_name: Name of the function to call
        args: Function arguments
        account: Account to send from
        w3: Web3 instance
        value: ETH value to send (in wei)
        gas_limit: Gas limit
    
    Returns:
        Transaction receipt
    """
    if w3 is None:
        w3 = get_web3()
    
    if account is None:
        account = get_account()
    
    if args is None:
        args = []
    
    try:
        # Get function
        function = getattr(contract.functions, function_name)
        
        # Get nonce
        nonce = w3.eth.get_transaction_count(account.address)
        
        # Build transaction
        txn = function(*args).build_transaction({
            'from': account.address,
            'nonce': nonce,
            'gas': gas_limit,
            'gasPrice': w3.eth.gas_price,
            'value': value,
            'chainId': w3.eth.chain_id
        })
        
        # Sign and send
        signed_txn = account.sign_transaction(txn)
        tx_hash = w3.eth.send_raw_transaction(signed_txn.raw_transaction)
        
        print_info(f"Transaction sent: {tx_hash.hex()}")
        
        # Wait for receipt
        receipt = wait_for_transaction(tx_hash, w3)
        
        return {
            'tx_hash': tx_hash.hex(),
            'receipt': receipt,
            'status': receipt['status']
        }
    
    except Exception as e:
        print_error(f"Transaction error: {str(e)}")
        raise

def call_function(
    contract,
    function_name: str,
    args: list = None
) -> Any:
    """
    Call a view/pure function (no transaction needed)
    
    Args:
        contract: Contract instance
        function_name: Name of the function
        args: Function arguments
    
    Returns:
        Function return value
    """
    if args is None:
        args = []
    
    try:
        function = getattr(contract.functions, function_name)
        result = function(*args).call()
        return result
    
    except Exception as e:
        print_error(f"Call error: {str(e)}")
        raise

def estimate_gas(
    contract,
    function_name: str,
    args: list = None,
    from_address: str = None,
    w3: Web3 = None
) -> int:
    """
    Estimate gas for a transaction
    
    Args:
        contract: Contract instance
        function_name: Name of the function
        args: Function arguments
        from_address: Sender address
        w3: Web3 instance
    
    Returns:
        Estimated gas amount
    """
    if w3 is None:
        w3 = get_web3()
    
    if args is None:
        args = []
    
    if from_address is None:
        account = get_account()
        from_address = account.address
    
    try:
        function = getattr(contract.functions, function_name)
        gas_estimate = function(*args).estimate_gas({'from': from_address})
        return gas_estimate
    
    except Exception as e:
        print_warning(f"Gas estimation failed: {str(e)}")
        return 500000  # Default fallback

def get_transaction_receipt(tx_hash: str, w3: Web3 = None) -> Dict[str, Any]:
    """
    Get transaction receipt
    
    Args:
        tx_hash: Transaction hash
        w3: Web3 instance
    
    Returns:
        Transaction receipt
    """
    if w3 is None:
        w3 = get_web3()
    
    try:
        receipt = w3.eth.get_transaction_receipt(tx_hash)
        return dict(receipt)
    except Exception as e:
        print_error(f"Error getting receipt: {str(e)}")
        raise

def get_balance(address: str, w3: Web3 = None) -> int:
    """
    Get ETH balance of an address
    
    Args:
        address: Address to check
        w3: Web3 instance
    
    Returns:
        Balance in wei
    """
    if w3 is None:
        w3 = get_web3()
    
    address = w3.to_checksum_address(address)
    balance = w3.eth.get_balance(address)
    return balance

def format_ether(wei_amount: int) -> str:
    """
    Convert wei to ether with formatting
    
    Args:
        wei_amount: Amount in wei
    
    Returns:
        Formatted ether string
    """
    ether = wei_amount / 1e18
    return f"{ether:.4f} ETH"

def get_block_number(w3: Web3 = None) -> int:
    """
    Get current block number
    
    Args:
        w3: Web3 instance
    
    Returns:
        Current block number
    """
    if w3 is None:
        w3 = get_web3()
    
    return w3.eth.block_number

def get_chain_id(w3: Web3 = None) -> int:
    """
    Get chain ID
    
    Args:
        w3: Web3 instance
    
    Returns:
        Chain ID
    """
    if w3 is None:
        w3 = get_web3()
    
    return w3.eth.chain_id

def compile_all_contracts() -> Dict[str, Dict[str, Any]]:
    """
    Compile all contracts in the contracts directory
    
    Returns:
        Dictionary with compilation results for each contract
    """
    contracts_dir = get_project_root() / "contracts"
    
    if not contracts_dir.exists():
        raise FileNotFoundError(f"Contracts directory not found: {contracts_dir}")
    
    # Find all .vy files
    contract_files = list(contracts_dir.glob("*.vy"))
    
    if not contract_files:
        raise FileNotFoundError(f"No .vy files found in {contracts_dir}")
    
    print_header("Compiling All Contracts")
    
    results = {}
    failed = []
    
    for contract_file in contract_files:
        contract_name = contract_file.stem  # Get filename without extension
        
        try:
            result = compile_contract(contract_name)
            results[contract_name] = result
            print_success(f"[OK] {contract_name}")
        except Exception as e:
            print_error(f"[FAIL] {contract_name}: {str(e)}")
            failed.append(contract_name)
    
    print("\n" + "="*60)
    print(f"Compiled: {len(results)}/{len(contract_files)}")
    if failed:
        print(f"Failed: {', '.join(failed)}")
    print("="*60 + "\n")
    
    return results