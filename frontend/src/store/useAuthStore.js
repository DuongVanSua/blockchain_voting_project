import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import apiService from '../services/apiService';

const useAuthStore = create(
  persist(
    (set) => ({
      // Auth state
      user: null,
      isAuthenticated: false,
      token: null,

      // Login
      login: async (email, password) => {
        try {
          const response = await apiService.login(email, password);
          
          if (response.success && response.user && response.token) {
            const accessToken = response.token.access_token;
            // Sync token with apiService
            apiService.setToken(accessToken);
            set({
              user: response.user,
              isAuthenticated: true,
              token: accessToken,
            });
            return { success: true, user: response.user };
          }
          
          return { success: false, error: response.detail || 'Đăng nhập thất bại' };
        } catch (error) {
          console.error('Login error:', error);
          return { success: false, error: error.message || 'Đăng nhập thất bại' };
        }
      },

      // Register
      register: async (name, email, phone, password) => {
        try {
          const response = await apiService.register({
            name,
            email,
            phone,
            password,
          });
          
          if (response.success && response.user && response.token) {
            const accessToken = response.token.access_token;
            // Sync token with apiService
            apiService.setToken(accessToken);
            set({
              user: response.user,
              isAuthenticated: true,
              token: accessToken,
            });
            return { success: true, user: response.user };
          }
          
          // Handle error response
          let errorMsg = 'Đăng ký thất bại';
          if (response.detail) {
            if (Array.isArray(response.detail)) {
              errorMsg = response.detail.map(err => err.msg || err).join('; ');
            } else if (typeof response.detail === 'string') {
              errorMsg = response.detail;
            }
          }
          return { success: false, error: errorMsg };
        } catch (error) {
          console.error('Register error:', error);
          // Ensure error.message is always a string
          const errorMsg = error?.message || 'Đăng ký thất bại';
          return { success: false, error: typeof errorMsg === 'string' ? errorMsg : 'Đăng ký thất bại' };
        }
      },

      // Logout
      logout: async () => {
        try {
          await apiService.logout();
        } catch (error) {
          console.warn('Logout error:', error);
        } finally {
          // Clear token from apiService
          apiService.setToken(null);
          set({
            user: null,
            isAuthenticated: false,
            token: null,
          });
        }
      },

      // Update user
      updateUser: (updates) => {
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        }));
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        token: state.token,
      }),
      // Handle errors in persist middleware
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          console.error('Error rehydrating auth store:', error);
        }
        // Sync token with apiService when store rehydrates
        if (state?.token) {
          apiService.setToken(state.token);
        }
      },
    },
  )
);

export default useAuthStore;

