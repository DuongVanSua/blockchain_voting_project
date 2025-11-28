import { useMutation, useQuery } from '@tanstack/react-query';
import { contractService } from '../services/contractService';
import { ipfsService } from '../services/ipfsService';
import apiService from '../services/apiService';
import { toast } from 'react-hot-toast';
import { useAppStore } from '../store/useAppStore';
import useAuthStore from '../store/useAuthStore';

export const useKYCWorkflow = () => {
  const { updateKYCStatus, updateUser, user } = useAppStore();
  const { user: authUser } = useAuthStore();

  // Get KYC status from backend API
  const { data: kycStatusData, isLoading } = useQuery({
    queryKey: ['kycStatus', authUser?.id],
    queryFn: async () => {
      if (!authUser?.id) return { status: 'NONE' };
      
      try {
        const response = await apiService.getKYCStatus();
        if (response.success) {
          return {
            status: response.status || 'NONE',
            kyc: response.kyc,
            rejectionReason: response.kyc?.rejected_reason,
          };
        }
        return { status: 'NONE' };
      } catch (error) {
        console.warn('Error fetching KYC status from API:', error);
        // Fallback to blockchain check if API fails
        if (user?.wallet?.address) {
          try {
            const eligibleResult = await contractService.isVoterEligible(user.wallet.address);
            if (eligibleResult && eligibleResult.success && eligibleResult.eligible) {
              return { status: 'APPROVED' };
            }
          } catch (blockchainError) {
            console.warn('Error checking blockchain KYC status:', blockchainError);
          }
        }
        return { status: 'NONE' };
      }
    },
    enabled: !!authUser?.id,
    retry: 1,
    retryDelay: 1000,
  });

  // Submit KYC mutation - Submit to backend API
  const submitKYCMutation = useMutation({
    mutationFn: async (kycData) => {
      // First upload documents to IPFS
      const documents = {
        idFront: kycData.idFrontHash,
        idBack: kycData.idBackHash,
        photo: kycData.photoHash,
      };

      // Upload KYC data to IPFS
      const ipfsResult = await ipfsService.uploadJSON({
        fullName: kycData.fullName,
        nationalId: kycData.nationalId,
        dateOfBirth: kycData.dateOfBirth,
        address: kycData.address,
        email: kycData.email,
        phone: kycData.phone,
        documents,
        timestamp: Date.now(),
      });

      if (!ipfsResult.success) {
        throw new Error('Failed to upload KYC data to IPFS');
      }

      // Submit to backend API
      const apiResponse = await apiService.submitKYC({
        full_name: kycData.fullName,
        national_id: kycData.nationalId,
        date_of_birth: kycData.dateOfBirth,
        address: kycData.address,
        email: kycData.email,
        phone: kycData.phone,
        id_front_hash: kycData.idFrontHash,
        id_back_hash: kycData.idBackHash,
        photo_hash: kycData.photoHash,
      });

      if (apiResponse.success) {
        return {
          success: true,
          kycId: apiResponse.kyc?.id,
          transactionHash: apiResponse.kyc?.transaction_hash,
          ipfsHash: ipfsResult.hash,
        };
      }
      throw new Error(apiResponse.error || 'Failed to submit KYC');
    },
    onSuccess: (data) => {
      updateKYCStatus('PENDING');
      if (data.ipfsHash) {
        updateUser({ kycHash: data.ipfsHash });
      }
      toast.success('Gửi KYC thành công! Đang chờ phê duyệt.');
    },
    onError: (error) => {
      toast.error(`Lỗi: ${error.message}`);
    },
  });

  // Register voter mutation (legacy, for backward compatibility)
  const registerVoterMutation = useMutation({
    mutationFn: async (kycData) => {
      return submitKYCMutation.mutateAsync({
        fullName: kycData.name || kycData.fullName,
        nationalId: kycData.nationalId,
        dateOfBirth: kycData.dateOfBirth,
        address: kycData.address,
        email: kycData.email,
        phone: kycData.phone,
        idFrontHash: kycData.idFrontHash,
        idBackHash: kycData.idBackHash,
        photoHash: kycData.photoHash,
      });
    },
  });

  return {
    // New API
    submitKYC: submitKYCMutation.mutateAsync,
    isSubmitting: submitKYCMutation.isPending,
    kycStatus: kycStatusData?.status || 'NONE',
    rejectionReason: kycStatusData?.reason,
    isLoading,
    
    // Legacy API (for backward compatibility)
    registerVoter: registerVoterMutation.mutate,
    isRegistering: registerVoterMutation.isPending,
  };
};

export default useKYCWorkflow;

