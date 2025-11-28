import { useQuery } from '@tanstack/react-query';
import { contractService } from '../services/contractService';

export const useElectionResults = (electionAddress) => {
  const { data: results, isLoading, error, refetch } = useQuery({
    queryKey: ['electionResults', electionAddress],
    queryFn: async () => {
      const result = await contractService.getElectionResults(electionAddress);
      if (result.success) {
        return result.results;
      }
      throw new Error(result.error || 'Failed to fetch election results');
    },
    enabled: !!electionAddress,
    refetchInterval: (_query) => {
      // Refetch every 10 seconds for active elections
      return 10000;
    },
  });

  return {
    results,
    isLoading,
    error,
    refetch,
  };
};

export default useElectionResults;

