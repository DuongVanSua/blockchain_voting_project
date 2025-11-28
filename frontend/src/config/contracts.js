// Contract addresses and configuration
// These should match the deployed contracts from backend/deployments/localhost/

export const CONTRACT_ADDRESSES = {
  VotingToken: '0x161Bff9Cdb34fBc7201d0E52Bff2e5257B411839',
  VoterRegistry: '0xe01F7d1a53FA3996e4cE3D1D851D96FF485b835c',
  ElectionFactory: '0x504E89ac21e69d107cae466133889aDFC06fEB97',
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

// Get current contract addresses
export const getContractAddresses = () => {
  return CONTRACT_ADDRESSES;
};

// Get current network config
export const getNetworkConfig = () => {
  return NETWORK_CONFIG[CURRENT_NETWORK] || NETWORK_CONFIG.localhost;
};
