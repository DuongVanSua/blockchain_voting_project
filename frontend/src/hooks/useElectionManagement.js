import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { contractService } from '../services/contractService';
import { toast } from 'react-hot-toast';

export const useElectionManagement = () => {
  const queryClient = useQueryClient();

  // Get all elections
  const { data: allElections = [], isLoading: isLoadingElections } = useQuery({
    queryKey: ['elections'],
    queryFn: async () => {
      try {
        const result = await contractService.getAllElections();
        if (result.success) {
          return result.elections || [];
        }
        console.warn('Failed to fetch elections:', result.error);
        return [];
      } catch (error) {
        console.error('Error fetching elections:', error);
        return [];
      }
    },
    refetchInterval: 30000, // Refetch every 30 seconds
    retry: 1,
    retryDelay: 1000,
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
      toast.success('Tạo cuộc bầu cử thành công!');
    },
    onError: (error) => {
      toast.error(`Lỗi: ${error.message}`);
    },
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

