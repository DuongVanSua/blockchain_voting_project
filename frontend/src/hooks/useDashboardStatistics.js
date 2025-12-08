import { useQuery } from '@tanstack/react-query';
import apiService from '../services/apiService';

export const useDashboardStatistics = (autoRefresh = true, interval = 30000) => {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboardStatistics'],
    queryFn: async () => {
      try {
        const response = await apiService.getDashboardStatistics();
        return response;
      } catch (error) {
        console.error('Error fetching dashboard statistics:', error);
        throw error;
      }
    },
    refetchInterval: autoRefresh ? interval : false,
    retry: 2,
    retryDelay: 1000,
  });

  return {
    statistics: data || {
      total_users: 0,
      approved_kyc: 0,
      pending_kyc: 0,
      rejected_kyc: 0,
      total_elections: 0,
      active_elections: 0,
      completed_elections: 0,
      voters_count: 0,
      admins_count: 0,
      auditors_count: 0,
    },
    isLoading,
    error,
    refetch,
  };
};

export default useDashboardStatistics;

