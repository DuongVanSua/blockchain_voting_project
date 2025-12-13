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


  async init() {
    try {

      if (window.ethereum) {
        this.provider = window.ethereum;
        this.web3 = new Web3(window.ethereum);


        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        if (accounts.length > 0) {
          this.account = accounts[0];
          this.isConnected = true;
        }


        window.ethereum.on('accountsChanged', (accounts) => {
          this.account = accounts.length > 0 ? accounts[0] : null;
          this.isConnected = accounts.length > 0;
        });


        window.ethereum.on('chainChanged', (_chainId) => {
          window.location.reload();
        });
      } else {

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


  disconnect() {
    this.account = null;
    this.isConnected = false;


  }


  async connectWithPrivateKey(privateKey) {
    try {
      if (!privateKey || typeof privateKey !== 'string') {
        throw new Error('Private key must be a non-empty string');
      }

      let normalizedKey = privateKey.trim();
      
      if (!normalizedKey.startsWith('0x')) {
        normalizedKey = '0x' + normalizedKey;
      }

      if (normalizedKey.length !== 66) {
        throw new Error('Invalid private key length. Expected 64 hex characters (with 0x prefix: 66 characters)');
      }

      const networkConfig = getNetworkConfig();
      this.provider = new Web3.providers.HttpProvider(networkConfig.rpcUrl);
      this.web3 = new Web3(this.provider);

      const account = this.web3.eth.accounts.privateKeyToAccount(normalizedKey);
      
      this.account = account.address;
      this.isConnected = true;
      this.privateKey = normalizedKey;

      this.web3.eth.accounts.wallet.clear();
      this.web3.eth.accounts.wallet.add(account);

      try {
        const balance = await this.web3.eth.getBalance(account.address);
        const balanceInEth = this.web3.utils.fromWei(balance, 'ether');
        
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.log('Account added to wallet:', account.address);
          // eslint-disable-next-line no-console
          console.log('Account balance:', balanceInEth, 'ETH');
        }

        if (parseFloat(balanceInEth) < 0.001) {
          console.warn('Account has low balance. Make sure the account has ETH in Ganache.');
        }
      } catch (balanceError) {
        console.warn('Could not check account balance:', balanceError);
      }

      return { success: true, account: this.account };
    } catch (error) {
      console.error('Private key connection error:', error);
      return { success: false, error: error.message };
    }
  }


  getAccount() {
    return this.account || null;
  }


  getWeb3() {
    if (!this.web3) {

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


  async getNetworkId() {
    if (!this.web3) return null;
    try {
      return await this.web3.eth.getChainId();
    } catch (error) {
      console.error('Get network ID error:', error);
      return null;
    }
  }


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


  async sendTransaction(transaction) {
    try {
      if (!this.web3 || !this.account) {
        throw new Error('Wallet not connected');
      }


      if (this.privateKey) {
        const account = this.web3.eth.accounts.privateKeyToAccount(this.privateKey);


        const nonce = await this.web3.eth.getTransactionCount(this.account);


        const gasPrice = await this.web3.eth.getGasPrice();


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


        const signedTx = account.signTransaction(tx);


        const receipt = await this.web3.eth.sendSignedTransaction(signedTx.rawTransaction);

        return { success: true, transactionHash: receipt.transactionHash, receipt: receipt };
      } else {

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


export const web3Service = new Web3Service();
export default web3Service;

