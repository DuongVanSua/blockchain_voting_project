import { Web3 } from 'web3';
import { getNetworkConfig, CURRENT_NETWORK } from '../config/contracts';

class Web3Service {
  constructor() {
    this.web3 = null;
    this.provider = null;
    this.account = null;
    this.network = CURRENT_NETWORK;
    this.isConnected = false;
  }

  /**
   * Initialize Web3 with injected provider (MetaMask) or RPC
   */
  async init() {
    try {
      // Try to use injected provider (MetaMask)
      if (window.ethereum) {
        this.provider = window.ethereum;
        this.web3 = new Web3(window.ethereum);
        
        // Request account access
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        if (accounts.length > 0) {
          this.account = accounts[0];
          this.isConnected = true;
        }

        // Listen for account changes
        window.ethereum.on('accountsChanged', (accounts) => {
          this.account = accounts.length > 0 ? accounts[0] : null;
          this.isConnected = accounts.length > 0;
        });

        // Listen for network changes
        window.ethereum.on('chainChanged', (_chainId) => {
          window.location.reload();
        });
      } else {
        // Fallback to RPC provider
        const networkConfig = getNetworkConfig();
        this.provider = new Web3.providers.HttpProvider(networkConfig.rpcUrl);
        this.web3 = new Web3(this.provider);
        this.isConnected = false;
      }

      return { success: true, account: this.account };
    } catch (error) {
      console.error('Web3 initialization error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Connect to MetaMask wallet
   */
  async connectWallet() {
    try {
      if (!window.ethereum) {
        throw new Error('MetaMask is not installed. Please install MetaMask to continue.');
      }

      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      if (accounts.length === 0) {
        throw new Error('No accounts found. Please unlock MetaMask.');
      }

      this.account = accounts[0];
      this.isConnected = true;
      this.web3 = new Web3(window.ethereum);

      // Check if we're on the correct network
      const chainId = await this.web3.eth.getChainId();
      const networkConfig = getNetworkConfig();
      
      if (chainId !== BigInt(networkConfig.chainId)) {
        await this.switchNetwork(networkConfig.chainId);
      }

      return { success: true, account: this.account };
    } catch (error) {
      console.error('Wallet connection error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Switch to the correct network
   */
  async switchNetwork(chainId) {
    try {
      if (!window.ethereum) {
        throw new Error('MetaMask is not installed');
      }

      const networkConfig = getNetworkConfig();
      
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: `0x${chainId.toString(16)}` }],
        });
      } catch (switchError) {
        // If the network doesn't exist, add it
        if (switchError.code === 4902) {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: `0x${chainId.toString(16)}`,
                chainName: networkConfig.name,
                rpcUrls: [networkConfig.rpcUrl],
                nativeCurrency: {
                  name: 'ETH',
                  symbol: 'ETH',
                  decimals: 18,
                },
              },
            ],
          });
        } else {
          throw switchError;
        }
      }

      return { success: true };
    } catch (error) {
      console.error('Network switch error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Disconnect wallet
   */
  disconnect() {
    this.account = null;
    this.isConnected = false;
    // Note: MetaMask doesn't have a disconnect method
    // The user needs to disconnect manually from MetaMask
  }

  /**
   * Connect using private key (for system wallet)
   */
  async connectWithPrivateKey(privateKey) {
    try {
      const { Account } = await import('web3-eth-accounts');
      const account = Account.fromPrivateKey(privateKey);
      
      // Initialize Web3 with RPC provider
      const networkConfig = getNetworkConfig();
      this.provider = new Web3.providers.HttpProvider(networkConfig.rpcUrl);
      this.web3 = new Web3(this.provider);
      
      this.account = account.address;
      this.isConnected = true;
      this.privateKey = privateKey; // Store for signing transactions
      
      return { success: true, account: this.account };
    } catch (error) {
      console.error('Private key connection error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get current account
   */
  getAccount() {
    return this.account || null;
  }

  /**
   * Get Web3 instance
   */
  getWeb3() {
    if (!this.web3) {
      // Try to initialize if not already done
      try {
        const networkConfig = getNetworkConfig();
        this.provider = new Web3.providers.HttpProvider(networkConfig.rpcUrl);
        this.web3 = new Web3(this.provider);
      } catch (error) {
        console.warn('Web3 not initialized, returning null');
        return null;
      }
    }
    return this.web3;
  }

  /**
   * Get network ID
   */
  async getNetworkId() {
    if (!this.web3) return null;
    try {
      return await this.web3.eth.getChainId();
    } catch (error) {
      console.error('Get network ID error:', error);
      return null;
    }
  }

  /**
   * Get account balance
   */
  async getBalance(address = null) {
    if (!this.web3) return '0';
    try {
      const addr = address || this.account;
      if (!addr) return '0';
      const balance = await this.web3.eth.getBalance(addr);
      return this.web3.utils.fromWei(balance, 'ether');
    } catch (error) {
      console.error('Get balance error:', error);
      return '0';
    }
  }

  /**
   * Sign a message
   */
  async signMessage(message) {
    try {
      if (!this.account || !window.ethereum) {
        throw new Error('Wallet not connected');
      }

      const signature = await window.ethereum.request({
        method: 'personal_sign',
        params: [message, this.account],
      });

      return { success: true, signature };
    } catch (error) {
      console.error('Sign message error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send a transaction
   */
  async sendTransaction(transaction) {
    try {
      if (!this.web3 || !this.account) {
        throw new Error('Wallet not connected');
      }

      // If using private key, sign and send manually
      if (this.privateKey) {
        const { Account } = await import('web3-eth-accounts');
        const account = Account.fromPrivateKey(this.privateKey);
        
        // Get transaction count (nonce)
        const nonce = await this.web3.eth.getTransactionCount(this.account);
        
        // Get gas price
        const gasPrice = await this.web3.eth.getGasPrice();
        
        // Build transaction
        const tx = {
          from: this.account,
          to: transaction.to,
          value: transaction.value || '0',
          gas: transaction.gas || await this.web3.eth.estimateGas({
            from: this.account,
            to: transaction.to,
            data: transaction.data,
          }),
          gasPrice: transaction.gasPrice || gasPrice,
          nonce: nonce,
          data: transaction.data || '0x',
        };
        
        // Sign transaction
        const signedTx = account.signTransaction(tx);
        
        // Send signed transaction
        const receipt = await this.web3.eth.sendSignedTransaction(signedTx.rawTransaction);
        
        return { success: true, transactionHash: receipt.transactionHash, receipt: receipt };
      } else {
        // Use MetaMask or injected provider
        const tx = await this.web3.eth.sendTransaction({
          from: this.account,
          ...transaction,
        });

        return { success: true, transactionHash: tx.transactionHash, receipt: tx };
      }
    } catch (error) {
      console.error('Send transaction error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Estimate gas for a transaction
   */
  async estimateGas(transaction) {
    try {
      if (!this.web3) {
        throw new Error('Web3 not initialized');
      }

      const gas = await this.web3.eth.estimateGas({
        from: this.account,
        ...transaction,
      });

      return { success: true, gas: gas.toString() };
    } catch (error) {
      console.error('Estimate gas error:', error);
      return { success: false, error: error.message };
    }
  }
}

// Export singleton instance
export const web3Service = new Web3Service();
export default web3Service;

