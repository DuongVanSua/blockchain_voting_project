import { useEffect, useState, useRef } from 'react';
import { web3Service } from '../services/web3Service';
import { useAppStore } from '../store/useAppStore';

const useWallet = () => {
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState(null);
  const [account, setAccount] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const { updateWallet, updateWalletStatus } = useAppStore();
  const user = useAppStore((state) => state.user);
  const walletAddressRef = useRef(null);
  const walletStatusRef = useRef(null);
  
  // Separate effect to watch for wallet changes in store
  useEffect(() => {
    const storeWallet = user?.wallet;
    const storeAddress = storeWallet?.address;
    const storeStatus = storeWallet?.status;
    
    // Only update if wallet from store is different and MetaMask is not connected
    if (!web3Service.isConnected && storeAddress && storeStatus === 'connected') {
      if (walletAddressRef.current !== storeAddress) {
        setAccount(storeAddress);
        setIsConnected(true);
        walletAddressRef.current = storeAddress;
        walletStatusRef.current = 'connected';
      }
    }
  }, [user?.wallet?.address, user?.wallet?.status, user?.wallet]);

  // Initialize and update wallet status
  useEffect(() => {
    let isMounted = true;
    
    // Initialize Web3 on mount (non-blocking)
    web3Service.init().then((result) => {
      if (!isMounted) return;
      if (result && result.success && result.account) {
        setAccount(result.account);
        setIsConnected(true);
        walletAddressRef.current = result.account;
        walletStatusRef.current = 'connected';
        updateWallet({
          address: result.account,
          status: 'connected',
        });
      } else {
        setAccount(null);
        setIsConnected(false);
        walletAddressRef.current = null;
        walletStatusRef.current = 'disconnected';
        updateWalletStatus('disconnected');
      }
    }).catch((error) => {
      if (!isMounted) return;
      console.warn('Web3 initialization warning:', error);
      setAccount(null);
      setIsConnected(false);
      walletAddressRef.current = null;
      walletStatusRef.current = 'disconnected';
      updateWalletStatus('disconnected');
    });

    // Check connection status periodically
    const checkConnection = async () => {
      if (!isMounted) return;
      
      try {
        const acc = web3Service.getAccount();
        const connected = web3Service.isConnected || false;
        
        // If MetaMask is connected, use it
        if (acc && connected) {
          if (walletAddressRef.current !== acc) {
            setAccount(acc);
            setIsConnected(true);
            walletAddressRef.current = acc;
            walletStatusRef.current = 'connected';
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
          }
        } else {
          // If MetaMask is not connected, check wallet from store
          const currentUser = useAppStore.getState().user;
          const storeWallet = currentUser?.wallet;
          const storeAddress = storeWallet?.address;
          const storeStatus = storeWallet?.status;
          
          if (storeAddress && storeStatus === 'connected') {
            if (walletAddressRef.current !== storeAddress) {
              setAccount(storeAddress);
              setIsConnected(true);
              walletAddressRef.current = storeAddress;
              walletStatusRef.current = 'connected';
            }
          } else {
            if (walletAddressRef.current !== null || walletStatusRef.current !== 'disconnected') {
              setAccount(null);
              setIsConnected(false);
              walletAddressRef.current = null;
              walletStatusRef.current = 'disconnected';
              updateWalletStatus('disconnected');
            }
          }
        }
      } catch (error) {
        if (!isMounted) return;
        console.warn('Wallet connection check error:', error);
        // Fallback to store wallet if MetaMask check fails
        const currentUser = useAppStore.getState().user;
        const storeWallet = currentUser?.wallet;
        const storeAddress = storeWallet?.address;
        const storeStatus = storeWallet?.status;
        
        if (storeAddress && storeStatus === 'connected') {
          if (walletAddressRef.current !== storeAddress) {
            setAccount(storeAddress);
            setIsConnected(true);
            walletAddressRef.current = storeAddress;
            walletStatusRef.current = 'connected';
          }
        } else {
          if (walletAddressRef.current !== null) {
            setAccount(null);
            setIsConnected(false);
            walletAddressRef.current = null;
            walletStatusRef.current = 'disconnected';
            updateWalletStatus('disconnected');
          }
        }
      }
    };

    // Check immediately
    checkConnection();
    
    // Then check periodically
    const interval = window.setInterval(checkConnection, 5000);
    
    return () => {
      isMounted = false;
      window.clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty dependency array - only run on mount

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
