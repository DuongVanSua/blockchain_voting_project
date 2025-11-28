import { useState, useEffect, useCallback } from 'react';
import { useAppStore } from '../store/useAppStore';

export const useActivityFeed = (autoRefresh = true, interval = 5000) => {
  const { realtimeFeed, pushRealtimeFeed } = useAppStore();
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Generate mock activities for demo (in production, fetch from backend/blockchain)
  const generateMockActivity = useCallback(() => {
    const activityTypes = [
      { icon: '', message: 'Cử tri mới đã bỏ phiếu', type: 'vote' },
      { icon: '', message: 'KYC đã được phê duyệt', type: 'kyc' },
      { icon: '', message: 'Người dùng mới đã đăng ký', type: 'registration' },
      { icon: '', message: 'Cuộc bầu cử mới đã được tạo', type: 'election' },
      { icon: '', message: 'Giao dịch đã được xác minh', type: 'verification' },
    ];

    const randomType = activityTypes[Math.floor(Math.random() * activityTypes.length)];
    return {
      ...randomType,
      timestamp: new Date().toLocaleString('vi-VN'),
      id: Date.now().toString(),
    };
  }, []);

  const fetchActivities = useCallback(() => {
    setIsLoading(true);
    
    // In production, fetch from backend/blockchain events
    // For now, use realtimeFeed from store and add mock activities
    const feedActivities = (realtimeFeed || []).map((item, index) => ({
      ...item,
      id: item.id || `feed-${index}`,
      timestamp: item.timestamp || new Date().toLocaleString('vi-VN'),
    }));

    // Add mock activities if feed is empty (for demo)
    if (feedActivities.length === 0 && Math.random() > 0.7) {
      const mockActivity = generateMockActivity();
      pushRealtimeFeed(mockActivity);
      setActivities([mockActivity, ...feedActivities]);
    } else {
      setActivities(feedActivities);
    }

    setIsLoading(false);
  }, [realtimeFeed, generateMockActivity, pushRealtimeFeed]);

  useEffect(() => {
    // Initial fetch
    fetchActivities();

    // Set up polling if autoRefresh is enabled
    if (autoRefresh) {
      const intervalId = window.setInterval(() => {
        // Occasionally add new activity
        if (Math.random() > 0.8) {
          const newActivity = generateMockActivity();
          pushRealtimeFeed(newActivity);
        }
        fetchActivities();
      }, interval);
      return () => window.clearInterval(intervalId);
    }
  }, [autoRefresh, interval, fetchActivities, generateMockActivity, pushRealtimeFeed]);

  return {
    activities,
    isLoading,
    refetch: fetchActivities,
  };
};

export default useActivityFeed;

