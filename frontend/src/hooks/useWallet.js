import { useEffect, useState } from 'react';
import { web3Service } from '../services/web3Service';
import { useAppStore } from '../store/useAppStore';

const useWallet = () => {
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState(null);
  const [account, setAccount] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const { updateWallet, updateWalletStatus } = useAppStore();

  // Initialize and update wallet status
  useEffect(() => {
    // Initialize Web3 on mount (non-blocking)
    web3Service.init().then((result) => {
      if (result && result.success && result.account) {
        setAccount(result.account);
        setIsConnected(true);
        updateWallet({
          address: result.account,
          status: 'connected',
        });
      } else {
        setAccount(null);
        setIsConnected(false);
        updateWalletStatus('disconnected');
      }
    }).catch((error) => {
      console.warn('Web3 initialization warning:', error);
      setAccount(null);
      setIsConnected(false);
      updateWalletStatus('disconnected');
    });

    // Check connection status periodically
    const checkConnection = async () => {
      try {
        const acc = web3Service.getAccount();
        const connected = web3Service.isConnected || false;
        setAccount(acc);
        setIsConnected(connected);
        
        if (acc && connected) {
          try {
            const balance = await web3Service.getBalance(acc);
            updateWallet({
              address: acc,
              balance,
              status: 'connected',
            });
          } catch (balanceError) {
            console.warn('Error getting balance:', balanceError);
          }
        } else {
          updateWalletStatus('disconnected');
        }
      } catch (error) {
        console.warn('Wallet connection check error:', error);
        setAccount(null);
        setIsConnected(false);
        updateWalletStatus('disconnected');
      }
    };

    // Check immediately
    checkConnection();
    
    // Then check periodically
    const interval = window.setInterval(checkConnection, 5000);
    return () => window.clearInterval(interval);
  }, [updateWallet, updateWalletStatus]);

  const connect = async () => {
    setIsConnecting(true);
    setError(null);

    try {
      const result = await web3Service.connectWallet();
      if (result.success) {
        setAccount(result.account);
        setIsConnected(true);
        try {
          const balance = await web3Service.getBalance(result.account);
          updateWallet({
            address: result.account,
            balance,
            status: 'connected',
          });
        } catch (balanceError) {
          console.warn('Error getting balance after connect:', balanceError);
        }
        return { success: true };
      } else {
        setError(result.error);
        setAccount(null);
        setIsConnected(false);
        return { success: false, error: result.error };
      }
    } catch (err) {
      const errorMsg = err.message || 'Failed to connect wallet';
      setError(errorMsg);
      setAccount(null);
      setIsConnected(false);
      return { success: false, error: errorMsg };
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnect = () => {
    web3Service.disconnect();
    setAccount(null);
    setIsConnected(false);
    updateWalletStatus('disconnected');
  };

  return {
    account,
    isConnected,
    isConnecting,
    error,
    connect,
    disconnect,
    getBalance: async () => {
      try {
        if (account) {
          return await web3Service.getBalance(account);
        }
        return '0';
      } catch (error) {
        console.warn('Error getting balance:', error);
        return '0';
      }
    },
  };
};

export default useWallet;
export { useWallet };
