export const CONTRACT_ADDRESSES = {
  VotingToken: '0x40f14A6Bf25A9A9Eb524EB27E6CD7eCbbce21B3a',
  VoterRegistry: '0x49931571a29b2abD9341ED0645482B2EaEcbd390',
  ElectionFactory: '0x49a272d7B3777954DEF877671CE35f8462C2ab99',
};

export const NETWORK_CONFIG = {
  localhost: {
      chainId: 1337,
      name: 'Localhost',
      rpcUrl: 'http://127.0.0.1:8545',
      blockExplorer: null,
  },
  sepolia: {
      chainId: 11155111,
      name: 'Sepolia',
      rpcUrl: 'https://sepolia.infura.io/v3/YOUR_PROJECT_ID',
      blockExplorer: 'https://sepolia.etherscan.io',
  },
};

export const IPFS_CONFIG = {
  local: {
      apiUrl: 'http://127.0.0.1:5001',
      gatewayUrl: 'http://127.0.0.1:8080/ipfs',
  },
  public: {
      gatewayUrl: 'https://ipfs.io/ipfs',
  },
  pinata: {
      apiKey: import.meta.env.VITE_PINATA_API_KEY || '',
      apiSecret: import.meta.env.VITE_PINATA_API_SECRET || '',
      gatewayUrl: 'https://gateway.pinata.cloud/ipfs',
  },
};

export const CURRENT_NETWORK = 'localhost';

export const getContractAddresses = () => {
  return CONTRACT_ADDRESSES;
};

export const getNetworkConfig = () => {
  return NETWORK_CONFIG[CURRENT_NETWORK] || NETWORK_CONFIG.localhost;
};