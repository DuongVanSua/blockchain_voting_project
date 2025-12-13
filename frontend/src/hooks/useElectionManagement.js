import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { contractService } from '../services/contractService';
import { ipfsService } from '../services/ipfsService';
import apiService from '../services/apiService';

export const useElectionManagement = () => {
  const queryClient = useQueryClient();


  const { data: allElections = [], isLoading: isLoadingElections } = useQuery({
    queryKey: ['elections'],
    queryFn: async () => {
      try {
        const initResult = await contractService.init();
        if (!initResult.success) {
          console.warn('Contract initialization failed:', initResult.error);
          return [];
        }

        const result = await contractService.getAllElections();
        if (result.success && result.elections) {
          const now = Math.floor(Date.now() / 1000);
          
          const electionsWithMetadata = await Promise.all(
            result.elections.map(async (election) => {
              const startTime = parseInt(election.startTime) || 0;
              const endTime = parseInt(election.endTime) || 0;
              let status = 'UPCOMING';
              if (now >= startTime && now <= endTime) {
                status = 'LIVE';
              } else if (now > endTime) {
                status = 'CLOSED';
              }
              
              const contractAddress = election.address || election.electionAddress || election.contractAddress;
              
              let ipfsMetadata = null;
              let ipfsHash = null;
              
              try {
                const dbElection = await apiService.getElectionByContract(contractAddress);
                if (dbElection?.ipfs_hash) {
                  ipfsHash = dbElection.ipfs_hash;
                  const metadataResult = await ipfsService.getJSON(ipfsHash);
                  if (metadataResult.success && metadataResult.data) {
                    ipfsMetadata = metadataResult.data;
                  }
                }
              } catch (error) {
                if (import.meta.env.DEV) {
                  console.warn(`Failed to fetch IPFS metadata for ${contractAddress}:`, error);
                }
              }
              
              return {
                id: election.electionId || election.id || contractAddress,
                title: ipfsMetadata?.title || election.title,
                description: ipfsMetadata?.description || election.description,
                electionType: ipfsMetadata?.electionType || election.electionType || election.election_type,
                startTime: startTime,
                endTime: endTime,
                status: status,
                electionAddress: contractAddress,
                address: contractAddress,
                contractAddress: contractAddress,
                createdBy: election.createdBy || election.created_by,
                createdAt: election.createdAt || election.created_at || startTime,
                candidates: election.candidates || [],
                ipfsHash: ipfsHash,
                ipfsMetadata: ipfsMetadata,
                bannerHash: ipfsMetadata?.bannerHash || null,
              };
            })
          );
          
          return electionsWithMetadata;
        }

        if (result.error && !result.error.includes('Wallet not connected')) {
          console.warn('Failed to fetch elections from blockchain:', result.error);
        }
        return [];
      } catch (error) {
        console.error('Error fetching elections from blockchain:', error);
        return [];
      }
    },
    refetchInterval: 30000,
    retry: 1,
    retryDelay: 1000,
    enabled: true,
  });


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

    },

  });


  const getElectionInfo = async (electionAddress) => {
    const result = await contractService.getElectionInfo(electionAddress);
    if (result.success) {
      return result.info;
    }
    throw new Error(result.error || 'Failed to get election info');
  };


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

