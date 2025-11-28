/**
 * Hook for KYC admin operations with backend API
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiService from '../services/apiService';
import { toast } from 'react-hot-toast';

export const useKYCAdmin = () => {
  const queryClient = useQueryClient();

  // Get pending KYC applications
  const {
    data: pendingKYCData,
    isLoading: isLoadingPending,
    refetch: refetchPending,
  } = useQuery({
    queryKey: ['pendingKYC'],
    queryFn: async () => {
      const response = await apiService.getPendingKYC(100);
      if (response.success) {
        return response;
      }
      throw new Error(response.error || 'Failed to fetch pending KYC');
    },
    refetchInterval: 30000, // Refetch every 30 seconds
    retry: 1,
  });

  // Approve KYC mutation
  const approveKYCMutation = useMutation({
    mutationFn: async ({ kycId, adminNotes }) => {
      const response = await apiService.approveKYC(kycId, adminNotes);
      if (response.success) {
        return response;
      }
      throw new Error(response.error || 'Failed to approve KYC');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingKYC'] });
      queryClient.invalidateQueries({ queryKey: ['kycStatus'] });
      toast.success('Đã phê duyệt KYC!');
    },
    onError: (error) => {
      toast.error(`Lỗi: ${error.message}`);
    },
  });

  // Reject KYC mutation
  const rejectKYCMutation = useMutation({
    mutationFn: async ({ kycId, reason, adminNotes }) => {
      const response = await apiService.rejectKYC(kycId, reason, adminNotes);
      if (response.success) {
        return response;
      }
      throw new Error(response.error || 'Failed to reject KYC');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pendingKYC'] });
      queryClient.invalidateQueries({ queryKey: ['kycStatus'] });
      toast.success('Đã từ chối KYC!');
    },
    onError: (error) => {
      toast.error(`Lỗi: ${error.message}`);
    },
  });

  return {
    pendingKYC: pendingKYCData?.submissions || [],
    pendingCount: pendingKYCData?.count || 0,
    isLoadingPending,
    refetchPending,
    approveKYC: approveKYCMutation.mutateAsync,
    rejectKYC: rejectKYCMutation.mutateAsync,
    isApproving: approveKYCMutation.isPending,
    isRejecting: rejectKYCMutation.isPending,
  };
};

export default useKYCAdmin;

