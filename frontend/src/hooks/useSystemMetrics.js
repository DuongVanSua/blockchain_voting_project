import { useState, useEffect, useCallback } from 'react';
import { web3Service } from '../services/web3Service';
import apiService from '../services/apiService';

export const useSystemMetrics = (autoRefresh = true, interval = 10000) => {
  const [metrics, setMetrics] = useState({
    networkStatus: 'unknown',
    networkId: null,
    gasPrice: '0',
    blockNumber: 0,
    ipfsStatus: 'unknown',
    ipfsConnected: false,
    ipfsError: null,
    tps: 0,
    lastUpdate: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchMetrics = useCallback(async () => {

    try {
      setIsLoading(true);
      setError(null);

      const web3 = web3Service.getWeb3();
      const newMetrics = {
        networkStatus: 'unknown',
        networkId: null,
        gasPrice: '0',
        blockNumber: 0,
        ipfsStatus: 'unknown',
        ipfsConnected: false,
        ipfsError: null,
        tps: 0,
        lastUpdate: null,
      };


      if (web3) {
        try {
          const [networkId, blockNumber, gasPrice] = await Promise.all([
            web3.eth.getChainId(),
            web3.eth.getBlockNumber(),
            web3.eth.getGasPrice(),
          ]);

          newMetrics.networkStatus = 'connected';

          newMetrics.networkId = typeof networkId === 'bigint' ? Number(networkId) : networkId;
          newMetrics.blockNumber = typeof blockNumber === 'bigint' ? Number(blockNumber) : blockNumber;
          newMetrics.gasPrice = web3.utils.fromWei(gasPrice, 'gwei');


          // eslint-disable-next-line no-console
          if (import.meta.env.DEV) console.log('Network metrics fetched:', {
            networkId: newMetrics.networkId,
            blockNumber: newMetrics.blockNumber,
            gasPrice: newMetrics.gasPrice
          });
        } catch (err) {
          newMetrics.networkStatus = 'disconnected';
          console.warn('Network metrics error:', err);
        }
      } else {
        newMetrics.networkStatus = 'disconnected';
        console.warn('Web3 not initialized');
      }


      try {
        const ipfsResponse = await apiService.getIPFSStatus();

        if (ipfsResponse && ipfsResponse.connected === true) {
          newMetrics.ipfsStatus = 'connected';
          newMetrics.ipfsConnected = true;
          newMetrics.ipfsError = null;
        } else {
          newMetrics.ipfsStatus = 'disconnected';
          newMetrics.ipfsConnected = false;
          newMetrics.ipfsError = ipfsResponse?.error || 'IPFS node not available, using public gateway';
        }
      } catch (err) {
        newMetrics.ipfsStatus = 'disconnected';
        newMetrics.ipfsConnected = false;
        newMetrics.ipfsError = err.message || 'Failed to check IPFS status';
        console.warn('IPFS status error:', err);
      }


      setMetrics((prevMetrics) => {

        if (newMetrics.blockNumber > prevMetrics.blockNumber && prevMetrics.lastUpdate) {
          const blockDiff = newMetrics.blockNumber - prevMetrics.blockNumber;
          const timeDiff = (Date.now() - new Date(prevMetrics.lastUpdate).getTime()) / 1000;
          newMetrics.tps = timeDiff > 0 ? parseFloat((blockDiff / timeDiff).toFixed(2)) : prevMetrics.tps || 0;
        } else {
          newMetrics.tps = prevMetrics.tps || 0;
        }

        newMetrics.lastUpdate = new Date().toISOString();





        return newMetrics;
      });
    } catch (err) {
      setError(err.message);
      console.error('Fetch metrics error:', err);
    } finally {
      setIsLoading(false);
    }

  }, []);

  useEffect(() => {

    fetchMetrics();


    if (autoRefresh) {
      const intervalId = window.setInterval(fetchMetrics, interval);
      return () => window.clearInterval(intervalId);
    }
  }, [autoRefresh, interval, fetchMetrics]);

  return {
    metrics,
    isLoading,
    error,
    refetch: fetchMetrics,
  };
};

export default useSystemMetrics;

