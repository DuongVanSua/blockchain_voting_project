import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { contractService } from '../services/contractService';

export const useElectionManagement = () => {
  const queryClient = useQueryClient();

  // Get all elections
  const { data: allElections = [], isLoading: isLoadingElections } = useQuery({
    queryKey: ['elections'],
    queryFn: async () => {
      try {
        // Ensure contracts are initialized
        const initResult = await contractService.init();
        if (!initResult.success) {
          console.warn('Contract initialization failed:', initResult.error);
          return [];
        }
        
        const result = await contractService.getAllElections();
        if (result.success) {
          return result.elections || [];
        }
        // Don't show toast for "Wallet not connected" during auto-refetch
        // Only log to console
        if (result.error && !result.error.includes('Wallet not connected')) {
          console.warn('Failed to fetch elections:', result.error);
        }
        return [];
      } catch (error) {
        // Don't show toast for wallet errors during auto-refetch
        if (!error.message?.includes('Wallet not connected')) {
          console.error('Error fetching elections:', error);
        }
        return [];
      }
    },
    refetchInterval: 30000, // Refetch every 30 seconds
    retry: 1,
    retryDelay: 1000,
    enabled: true, // Always enabled
    // Don't show error toasts for query errors
    onError: () => {
      // Silently handle errors - don't show toast
    },
  });

  // Create election mutation
  const createElectionMutation = useMutation({
    mutationFn: async (electionData) => {
      const result = await contractService.createElection(
        electionData.title,
        electionData.description,
        electionData.electionType,
        electionData.startTime,
        electionData.endTime,
        electionData.candidates
      );
      if (result.success) {
        return result;
      }
      throw new Error(result.error || 'Failed to create election');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['elections'] });
      // Don't show toast here - component will handle it via onSuccess callback
    },
    // Don't show error toast here - component will handle it via onError callback
  });

  // Get election info
  const getElectionInfo = async (electionAddress) => {
    const result = await contractService.getElectionInfo(electionAddress);
    if (result.success) {
      return result.info;
    }
    throw new Error(result.error || 'Failed to get election info');
  };

  // Get candidates
  const getCandidates = async (electionAddress) => {
    const result = await contractService.getCandidates(electionAddress);
    if (result.success) {
      return result.candidates;
    }
    throw new Error(result.error || 'Failed to get candidates');
  };

  return {
    allElections,
    isLoadingElections,
    createElection: createElectionMutation.mutate,
    isCreatingElection: createElectionMutation.isPending,
    getElectionInfo,
    getCandidates,
  };
};

export default useElectionManagement;

