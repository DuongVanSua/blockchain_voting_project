import { useState, useEffect, useCallback } from 'react';
import { web3Service } from '../services/web3Service';
import { ipfsService } from '../services/ipfsService';

export const useSystemMetrics = (autoRefresh = true, interval = 10000) => {
  const [metrics, setMetrics] = useState({
    networkStatus: 'unknown',
    networkId: null,
    gasPrice: '0',
    blockNumber: 0,
    ipfsStatus: 'unknown',
    ipfsConnected: false,
    tps: 0, // Transactions per second (estimated)
    lastUpdate: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchMetrics = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const web3 = web3Service.getWeb3();
      const newMetrics = { ...metrics };

      // Network status
      if (web3) {
        try {
          const networkId = await web3.eth.net.getId();
          const blockNumber = await web3.eth.getBlockNumber();
          const gasPrice = await web3.eth.getGasPrice();

          newMetrics.networkStatus = 'connected';
          newMetrics.networkId = networkId;
          newMetrics.blockNumber = blockNumber;
          newMetrics.gasPrice = web3.utils.fromWei(gasPrice, 'gwei');
        } catch (err) {
          newMetrics.networkStatus = 'disconnected';
          console.warn('Network metrics error:', err);
        }
      } else {
        newMetrics.networkStatus = 'disconnected';
      }

      // IPFS status
      try {
        const ipfsStatus = await ipfsService.getStatus();
        newMetrics.ipfsStatus = ipfsStatus.connected ? 'connected' : 'disconnected';
        newMetrics.ipfsConnected = ipfsStatus.connected;
      } catch (err) {
        newMetrics.ipfsStatus = 'disconnected';
        newMetrics.ipfsConnected = false;
      }

      // Calculate TPS (simplified - in production, track actual transactions)
      // For now, estimate based on block time
      if (newMetrics.blockNumber > metrics.blockNumber) {
        const blockDiff = newMetrics.blockNumber - metrics.blockNumber;
        const timeDiff = metrics.lastUpdate 
          ? (Date.now() - new Date(metrics.lastUpdate).getTime()) / 1000 
          : interval / 1000;
        newMetrics.tps = timeDiff > 0 ? (blockDiff / timeDiff).toFixed(2) : 0;
      }

      newMetrics.lastUpdate = new Date().toISOString();
      setMetrics(newMetrics);
    } catch (err) {
      setError(err.message);
      console.error('Fetch metrics error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [metrics, interval]);

  useEffect(() => {
    // Initial fetch
    fetchMetrics();

    // Set up polling if autoRefresh is enabled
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

