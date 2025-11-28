/**
 * Hook for user management with backend API
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiService from '../services/apiService';
import { toast } from 'react-hot-toast';

export const useUsers = (params = {}) => {
  const queryClient = useQueryClient();

  // Get users list
  const {
    data: usersData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['users', params],
    queryFn: async () => {
      const response = await apiService.getUsers(params);
      // Backend returns { users: [...], total: ..., page: ..., limit: ... }
      // or { success: true, users: [...] }
      if (response.success || (response.users && Array.isArray(response.users))) {
        return response;
      }
      throw new Error(response.error || response.detail || 'Failed to fetch users');
    },
    retry: 1,
    retryDelay: 1000,
  });

  // Create user mutation
  const createUserMutation = useMutation({
    mutationFn: async (userData) => {
      const response = await apiService.createUser(userData);
      if (response.success) {
        return response;
      }
      throw new Error(response.error || 'Failed to create user');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Tạo user thành công!');
    },
    onError: (error) => {
      toast.error(`Lỗi: ${error.message}`);
    },
  });

  // Update user mutation
  const updateUserMutation = useMutation({
    mutationFn: async ({ userId, userData }) => {
      const response = await apiService.updateUser(userId, userData);
      if (response.success) {
        return response;
      }
      throw new Error(response.error || 'Failed to update user');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Cập nhật user thành công!');
    },
    onError: (error) => {
      toast.error(`Lỗi: ${error.message}`);
    },
  });

  // Block user mutation
  const blockUserMutation = useMutation({
    mutationFn: async (userId) => {
      const response = await apiService.blockUser(userId);
      if (response.success) {
        return response;
      }
      throw new Error(response.error || 'Failed to block user');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Đã khóa user!');
    },
    onError: (error) => {
      toast.error(`Lỗi: ${error.message}`);
    },
  });

  // Unblock user mutation
  const unblockUserMutation = useMutation({
    mutationFn: async (userId) => {
      const response = await apiService.unblockUser(userId);
      if (response.success) {
        return response;
      }
      throw new Error(response.error || 'Failed to unblock user');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Đã mở khóa user!');
    },
    onError: (error) => {
      toast.error(`Lỗi: ${error.message}`);
    },
  });

  // Delete user mutation
  const deleteUserMutation = useMutation({
    mutationFn: async (userId) => {
      const response = await apiService.deleteUser(userId);
      if (response.success) {
        return response;
      }
      throw new Error(response.error || 'Failed to delete user');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Đã xóa user!');
    },
    onError: (error) => {
      toast.error(`Lỗi: ${error.message}`);
    },
  });

  return {
    users: usersData?.users || [],
    total: usersData?.total || 0,
    page: usersData?.page || 1,
    limit: usersData?.limit || 100,
    isLoading,
    error,
    refetch,
    createUser: createUserMutation.mutateAsync,
    updateUser: updateUserMutation.mutateAsync,
    blockUser: blockUserMutation.mutateAsync,
    unblockUser: unblockUserMutation.mutateAsync,
    deleteUser: deleteUserMutation.mutateAsync,
    isCreating: createUserMutation.isPending,
    isUpdating: updateUserMutation.isPending,
    isBlocking: blockUserMutation.isPending,
    isUnblocking: unblockUserMutation.isPending,
    isDeleting: deleteUserMutation.isPending,
  };
};

export default useUsers;

