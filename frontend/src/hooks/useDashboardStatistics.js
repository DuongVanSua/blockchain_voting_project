import { useQuery } from '@tanstack/react-query';
import apiService from '../services/apiService';
import { contractService } from '../services/contractService';

export const useDashboardStatistics = (autoRefresh = true, interval = 30000) => {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboardStatistics'],
    queryFn: async () => {
      try {
        const userStats = await apiService.getDashboardStatistics();
        
        const initResult = await contractService.init();
        let electionStats = {
          total_elections: 0,
          active_elections: 0,
          completed_elections: 0,
          active_elections_list: [],
        };
        
        if (initResult.success) {
          const result = await contractService.getAllElections();
          if (result.success && result.elections) {
            const now = Math.floor(Date.now() / 1000);
            const elections = result.elections.map(e => ({
              id: e.electionId || e.id || e.address,
              title: e.title,
              start_time: new Date((parseInt(e.startTime) || 0) * 1000).toISOString(),
              end_time: new Date((parseInt(e.endTime) || 0) * 1000).toISOString(),
              status: (() => {
                const start = parseInt(e.startTime) || 0;
                const end = parseInt(e.endTime) || 0;
                if (now >= start && now <= end) return 'LIVE';
                if (now > end) return 'CLOSED';
                return 'UPCOMING';
              })(),
            }));
            
            electionStats = {
              total_elections: elections.length,
              active_elections: elections.filter(e => e.status === 'LIVE').length,
              completed_elections: elections.filter(e => e.status === 'CLOSED').length,
              active_elections_list: elections.filter(e => e.status === 'LIVE'),
            };
          }
        }
        
        return {
          ...userStats,
          ...electionStats,
        };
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
      active_elections_list: [],
    },
    isLoading,
    error,
    refetch,
  };
};

export default useDashboardStatistics;

