/**
 * API Configuration
 */
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const API_ENDPOINTS = {
  // Authentication
  AUTH: {
    REGISTER: `${API_BASE_URL}/api/auth/register`,
    LOGIN: `${API_BASE_URL}/api/auth/login`,
    LOGOUT: `${API_BASE_URL}/api/auth/logout`,
    REFRESH: `${API_BASE_URL}/api/auth/refresh`,
    ME: `${API_BASE_URL}/api/auth/me`,
  },
  // Users
  USERS: {
    LIST: `${API_BASE_URL}/api/users`,
    DETAIL: (id) => `${API_BASE_URL}/api/users/${id}`,
    CREATE: `${API_BASE_URL}/api/users`,
    UPDATE: (id) => `${API_BASE_URL}/api/users/${id}`,
    BLOCK: (id) => `${API_BASE_URL}/api/users/${id}/block`,
    UNBLOCK: (id) => `${API_BASE_URL}/api/users/${id}/unblock`,
    DELETE: (id) => `${API_BASE_URL}/api/users/${id}`,
  },
  // KYC
  KYC: {
    SUBMIT: `${API_BASE_URL}/api/kyc/submit`,
    STATUS: `${API_BASE_URL}/api/kyc/status`,
    SUBMISSIONS: `${API_BASE_URL}/api/kyc/submissions`,
    PENDING: `${API_BASE_URL}/api/kyc/pending`,
    DETAIL: (id) => `${API_BASE_URL}/api/kyc/${id}`,
    APPROVE: (id) => `${API_BASE_URL}/api/kyc/${id}/approve`,
    REJECT: (id) => `${API_BASE_URL}/api/kyc/${id}/reject`,
  },
};

export default API_BASE_URL;

