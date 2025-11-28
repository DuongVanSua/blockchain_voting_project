import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { contractService } from '../services/contractService';
import { ipfsService } from '../services/ipfsService';
import { web3Service } from '../services/web3Service';
import { toast } from 'react-hot-toast';
import { useAppStore } from '../store/useAppStore';

export const useVotingWorkflow = (electionAddress) => {
  const queryClient = useQueryClient();
  const { user } = useAppStore();

  // Get election info
  const { data: electionInfo, isLoading: isLoadingElection } = useQuery({
    queryKey: ['election', electionAddress],
    queryFn: async () => {
      const result = await contractService.getElectionInfo(electionAddress);
      if (result.success) {
        return result.info;
      }
      throw new Error(result.error || 'Failed to fetch election info');
    },
    enabled: !!electionAddress,
    refetchInterval: 10000, // Refetch every 10 seconds for live elections
  });

  // Get candidates
  const { data: candidates = [], isLoading: isLoadingCandidates } = useQuery({
    queryKey: ['candidates', electionAddress],
    queryFn: async () => {
      const result = await contractService.getCandidates(electionAddress);
      if (result.success) {
        return result.candidates;
      }
      throw new Error(result.error || 'Failed to fetch candidates');
    },
    enabled: !!electionAddress,
  });

  // Check if user has voted
  const { data: hasVoted = false } = useQuery({
    queryKey: ['hasVoted', electionAddress, user.wallet?.address],
    queryFn: async () => {
      if (!user.wallet?.address) return false;
      const result = await contractService.hasVoted(electionAddress, user.wallet.address);
      if (result.success) {
        return result.hasVoted;
      }
      return false;
    },
    enabled: !!electionAddress && !!user.wallet?.address,
  });

  // Cast vote mutation
  const castVoteMutation = useMutation({
    mutationFn: async ({ candidateId, voteData }) => {
      // Generate vote hash (in production, this would use encryption)
      const voteHash = web3Service.getWeb3().utils.keccak256(
        JSON.stringify({
          candidateId,
          timestamp: Date.now(),
          voter: user.wallet.address,
        })
      );

      // Upload vote receipt to IPFS (optional, for audit trail)
      let receiptHash = null;
      if (voteData) {
        const ipfsResult = await ipfsService.uploadJSON({
          electionAddress,
          candidateId,
          timestamp: Date.now(),
          voter: user.wallet.address,
          // Note: We don't store the actual vote choice in plain text
        });
        if (ipfsResult.success) {
          receiptHash = ipfsResult.hash;
        }
      }

      // Cast vote on blockchain
      const result = await contractService.castVote(electionAddress, candidateId, voteHash);
      if (result.success) {
        return {
          transactionHash: result.transactionHash,
          receiptHash,
        };
      }
      throw new Error(result.error || 'Failed to cast vote');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hasVoted', electionAddress] });
      queryClient.invalidateQueries({ queryKey: ['election', electionAddress] });
      queryClient.invalidateQueries({ queryKey: ['candidates', electionAddress] });
      queryClient.invalidateQueries({ queryKey: ['electionResults', electionAddress] });
      toast.success('Bỏ phiếu thành công!');
    },
    onError: (error) => {
      toast.error(`Lỗi: ${error.message}`);
    },
  });

  const castVote = (data, callbacks) => {
    castVoteMutation.mutate(data, {
      onSuccess: (result) => {
        if (callbacks?.onSuccess) {
          callbacks.onSuccess(result);
        }
      },
      onError: (error) => {
        if (callbacks?.onError) {
          callbacks.onError(error);
        }
      },
    });
  };

  return {
    electionInfo,
    isLoadingElection,
    candidates,
    isLoadingCandidates,
    hasVoted,
    castVote,
    isCastingVote: castVoteMutation.isPending,
  };
};

export default useVotingWorkflow;

