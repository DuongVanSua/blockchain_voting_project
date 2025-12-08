import { useState, useEffect, useCallback } from 'react';
import apiService from '../services/apiService';

export const useActivityFeed = (autoRefresh = true, interval = 5000) => {
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchActivities = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await apiService.getActivities({ page: 1, limit: 50 });
      
      if (response.success && response.activities) {
        // Format activities for display
        const formattedActivities = response.activities.map((activity) => ({
          id: activity.id,
          message: activity.message,
          type: activity.type,
          timestamp: activity.timestamp,
          user_name: activity.user_name,
          details: activity.details || {}
        }));
        
        setActivities(formattedActivities);
      } else {
        setActivities([]);
      }
    } catch (err) {
      console.error('Error fetching activities:', err);
      setError(err.message);
      setActivities([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Initial fetch
    fetchActivities();

    // Set up polling if autoRefresh is enabled
    if (autoRefresh) {
      const intervalId = window.setInterval(fetchActivities, interval);
      return () => window.clearInterval(intervalId);
    }
  }, [autoRefresh, interval, fetchActivities]);

  return {
    activities,
    isLoading,
    error,
    refetch: fetchActivities,
  };
};

export default useActivityFeed;

