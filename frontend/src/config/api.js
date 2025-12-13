const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const API_ENDPOINTS = {

  AUTH: {
    REGISTER: `${API_BASE_URL}/api/auth/register`,
    LOGIN: `${API_BASE_URL}/api/auth/login`,
    LOGOUT: `${API_BASE_URL}/api/auth/logout`,
    REFRESH: `${API_BASE_URL}/api/auth/refresh`,
    ME: `${API_BASE_URL}/api/auth/me`,
  },

  USERS: {
    LIST: `${API_BASE_URL}/api/users`,
    DETAIL: (id) => `${API_BASE_URL}/api/users/${id}`,
    CREATE: `${API_BASE_URL}/api/users`,
    UPDATE: (id) => `${API_BASE_URL}/api/users/${id}`,
    BLOCK: (id) => `${API_BASE_URL}/api/users/${id}/block`,
    UNBLOCK: (id) => `${API_BASE_URL}/api/users/${id}/unblock`,
    DELETE: (id) => `${API_BASE_URL}/api/users/${id}`,
  },

  KYC: {
    SUBMIT: `${API_BASE_URL}/api/kyc/submit`,
    STATUS: `${API_BASE_URL}/api/kyc/status`,
    SUBMISSIONS: `${API_BASE_URL}/api/kyc/submissions`,
    PENDING: `${API_BASE_URL}/api/kyc/pending`,
    DETAIL: (id) => `${API_BASE_URL}/api/kyc/${id}`,
    APPROVE: (id) => `${API_BASE_URL}/api/kyc/${id}/approve`,
    REJECT: (id) => `${API_BASE_URL}/api/kyc/${id}/reject`,
  },

  ELECTIONS: {
    LIST: `${API_BASE_URL}/api/elections`,
    CREATE: `${API_BASE_URL}/api/elections`,
    DETAIL: (id) => `${API_BASE_URL}/api/elections/${id}`,
    BY_CONTRACT: (address) => `${API_BASE_URL}/api/elections/by-contract/${address}`,
    UPDATE_CONTRACT: (id) => `${API_BASE_URL}/api/elections/${id}/contract`,
    UPDATE_IPFS: (id) => `${API_BASE_URL}/api/elections/${id}/ipfs`,
    UPSERT_IPFS_BY_CONTRACT: (address) => `${API_BASE_URL}/api/elections/by-contract/${address}/ipfs`,
    PAUSE: (id) => `${API_BASE_URL}/api/elections/${id}/pause`,
    RESUME: (id) => `${API_BASE_URL}/api/elections/${id}/resume`,
  },

  IPFS: {
    STATUS: `${API_BASE_URL}/api/ipfs/status`,
    UPLOAD_FILE: `${API_BASE_URL}/api/ipfs/upload/file`,
    UPLOAD_JSON: `${API_BASE_URL}/api/ipfs/upload/json`,
    FILE: (hash) => `${API_BASE_URL}/api/ipfs/file/${hash}`,
    JSON: (hash) => `${API_BASE_URL}/api/ipfs/json/${hash}`,
    PIN: (hash) => `${API_BASE_URL}/api/ipfs/pin/${hash}`,
    UNPIN: (hash) => `${API_BASE_URL}/api/ipfs/pin/${hash}`,
  },

  ACTIVITIES: {
    LIST: `${API_BASE_URL}/api/activities`,
  },

  WALLET: {
    SYSTEM: `${API_BASE_URL}/api/wallet/system`,
    SYSTEM_CREATE: `${API_BASE_URL}/api/wallet/system/create`,
    SYSTEM_PRIVATE_KEY: `${API_BASE_URL}/api/wallet/system/private-key`,
  },

  DASHBOARD: {
    STATISTICS: `${API_BASE_URL}/api/dashboard/statistics`,
  },
};

export default API_BASE_URL;