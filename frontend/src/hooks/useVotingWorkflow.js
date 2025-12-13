import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { contractService } from '../services/contractService';
import { ipfsService } from '../services/ipfsService';
import { web3Service } from '../services/web3Service';
import { toast } from 'react-hot-toast';
import { useAppStore } from '../store/useAppStore';

export const useVotingWorkflow = (electionAddress) => {
  const queryClient = useQueryClient();
  const { user } = useAppStore();


  const { data: electionInfo, isLoading: isLoadingElection, error: electionError } = useQuery({
    queryKey: ['election', electionAddress],
    queryFn: async () => {
      const result = await contractService.getElectionInfo(electionAddress);
      if (result.success) {
        return result.info;
      }
      throw new Error(result.error || 'Failed to fetch election info');
    },
    enabled: !!electionAddress,
    refetchInterval: 10000,
  });


  const { data: candidates = [], isLoading: isLoadingCandidates, error: candidatesError } = useQuery({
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


  const castVoteMutation = useMutation({
    mutationFn: async ({ candidateId, voteData }) => {

      const voteHash = web3Service.getWeb3().utils.keccak256(
        JSON.stringify({
          candidateId,
          timestamp: Date.now(),
          voter: user.wallet.address,
        })
      );
      
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.log('🔐 Vote Hash Generated:');
        // eslint-disable-next-line no-console
        console.log(`   Vote Hash (bytes32): ${voteHash}`);
      }


      let receiptHash = null;
      if (voteData) {
        const ipfsResult = await ipfsService.uploadJSON({
          schema_version: '1.0',
          schema_type: 'vote_receipt',
          electionAddress,
          candidateId,
          voteHash: voteHash,
          timestamp: Date.now(),
        });
        if (ipfsResult.success) {
          receiptHash = ipfsResult.hash;
          if (import.meta.env.DEV) {
            // eslint-disable-next-line no-console
            console.log('📤 Vote Receipt uploaded to IPFS:');
            // eslint-disable-next-line no-console
            console.log(`   Receipt Hash (CID): ${receiptHash}`);
          }
        }
      }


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

  const votingError = electionError || candidatesError;

  return {
    electionInfo,
    isLoadingElection,
    candidates,
    isLoadingCandidates,
    hasVoted,
    castVote,
    isCastingVote: castVoteMutation.isPending,
    error: votingError,
  };
};

export default useVotingWorkflow;

