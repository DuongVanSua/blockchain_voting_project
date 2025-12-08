/**
 * API Service - Handles all HTTP requests to backend
 */
import { API_ENDPOINTS } from '../config/api';

class APIService {
  constructor() {
    this.baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
    // Load token from localStorage on initialization
    this.token = typeof window !== 'undefined' ? localStorage.getItem('api_token') : null;
  }

  /**
   * Set authentication token
   */
  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem('api_token', token);
    } else {
      localStorage.removeItem('api_token');
    }
  }

  /**
   * Get authentication token
   */
  getToken() {
    if (!this.token) {
      this.token = localStorage.getItem('api_token');
    }
    return this.token;
  }

  /**
   * Get headers for requests
   */
  getHeaders(includeAuth = true) {
    const headers = {
      'Content-Type': 'application/json',
    };

    if (includeAuth) {
      const token = this.getToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.debug('[API] Token found, adding to headers');
        }
      } else {
        if (import.meta.env.DEV) {
          console.warn('[API] No token available for authenticated request');
          console.warn('[API] Token in instance:', this.token);
          console.warn('[API] Token in localStorage:', localStorage.getItem('api_token'));
        }
      }
    }

    return headers;
  }

  /**
   * Handle response
   */
  async handleResponse(response) {
    const contentType = response.headers.get('content-type');
    const isJson = contentType && contentType.includes('application/json');

    let data;
    if (isJson) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      // Handle FastAPI validation errors (422)
      let errorMessage = `HTTP error! status: ${response.status}`;
      
      if (data) {
        // FastAPI validation errors return detail as array
        if (data.detail) {
          if (Array.isArray(data.detail)) {
            // Join all validation error messages
            errorMessage = data.detail
              .map(err => {
                if (typeof err === 'string') {
                  return err;
                }
                if (err && typeof err === 'object') {
                  const field = err.loc && Array.isArray(err.loc) && err.loc.length > 1 
                    ? err.loc[err.loc.length - 1] 
                    : 'field';
                  const msg = err.msg || err.message || JSON.stringify(err);
                  return `${field}: ${msg}`;
                }
                return String(err);
              })
              .join('; ');
          } else if (typeof data.detail === 'string') {
            errorMessage = data.detail;
          } else if (data.detail && typeof data.detail === 'object') {
            errorMessage = JSON.stringify(data.detail);
          }
        } else if (data.error) {
          errorMessage = typeof data.error === 'string' ? data.error : JSON.stringify(data.error);
        } else if (data.message) {
          errorMessage = typeof data.message === 'string' ? data.message : JSON.stringify(data.message);
        } else if (typeof data === 'string') {
          errorMessage = data;
        } else if (typeof data === 'object') {
          // Try to extract meaningful error message from object
          errorMessage = JSON.stringify(data);
        } else {
          errorMessage = String(data);
        }
      }
      
      // Ensure errorMessage is always a string
      const finalErrorMessage = typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage);
      throw new Error(finalErrorMessage);
    }

    return data;
  }

  /**
   * Generic request method
   */
  async request(url, options = {}) {
    const {
      method = 'GET',
      body = null,
      headers = {},
      includeAuth = true,
    } = options;

    const requestHeaders = {
      ...this.getHeaders(includeAuth),
      ...headers,
    };

    const config = {
      method,
      headers: requestHeaders,
    };

    if (body && method !== 'GET') {
      config.body = JSON.stringify(body);
    }

    // Debug logging in development
    if (import.meta.env.DEV) {
      if (includeAuth) {
        const token = this.getToken();
        if (!token) {
          console.warn(`[API] Request to ${url} has no token`);
          console.warn(`[API] Headers:`, requestHeaders);
        } else {
          // eslint-disable-next-line no-console
          console.debug(`[API] Request to ${url} with token: ${token.substring(0, 20)}...`);
          // eslint-disable-next-line no-console
          console.debug(`[API] Authorization header:`, requestHeaders.Authorization ? `${requestHeaders.Authorization.substring(0, 30)}...` : 'MISSING');
        }
      }
    }

    try {
      const response = await window.fetch(url, config);
      
      // Log response status in dev mode
      if (import.meta.env.DEV && !response.ok) {
        console.error(`[API] Request failed: ${method} ${url} - ${response.status} ${response.statusText}`);
        if (response.status === 401) {
          console.error(`[API] 401 Unauthorized - Token may be missing or invalid`);
          console.error(`[API] Request headers:`, Object.keys(requestHeaders));
          console.error(`[API] Has Authorization header:`, !!requestHeaders.Authorization);
        }
      }
      
      return await this.handleResponse(response);
    } catch (error) {
      console.error('API request error:', error);
      // Ensure error message is always a string
      if (error instanceof Error) {
        throw error;
      } else {
        const errorMsg = typeof error === 'string' ? error : JSON.stringify(error);
        throw new Error(errorMsg);
      }
    }
  }

  // ========== Authentication Methods ==========

  /**
   * Register new user
   */
  async register(userData) {
    return this.request(API_ENDPOINTS.AUTH.REGISTER, {
      method: 'POST',
      body: userData,
      includeAuth: false,
    });
  }

  /**
   * Login user
   */
  async login(email, password) {
    const response = await this.request(API_ENDPOINTS.AUTH.LOGIN, {
      method: 'POST',
      body: { email, password },
      includeAuth: false,
    });

    if (response.success && response.token) {
      this.setToken(response.token.access_token);
    }

    return response;
  }

  /**
   * Logout user
   */
  async logout() {
    try {
      await this.request(API_ENDPOINTS.AUTH.LOGOUT, {
        method: 'POST',
      });
    } catch (error) {
      // Ignore errors on logout
      console.warn('Logout error:', error);
    } finally {
      this.setToken(null);
    }
  }

  /**
   * Refresh token
   */
  async refreshToken(refreshToken) {
    const response = await this.request(API_ENDPOINTS.AUTH.REFRESH, {
      method: 'POST',
      body: { refresh_token: refreshToken },
      includeAuth: false,
    });

    if (response.success && response.token) {
      this.setToken(response.token.access_token);
    }

    return response;
  }

  /**
   * Get current user
   */
  async getCurrentUser() {
    return this.request(API_ENDPOINTS.AUTH.ME);
  }

  // ========== User Methods ==========

  /**
   * Get users list
   */
  async getUsers(params = {}) {
    // Filter out null, undefined, and empty string values
    const cleanParams = {};
    Object.keys(params).forEach(key => {
      const value = params[key];
      if (value !== null && value !== undefined && value !== '' && value !== 'null' && value !== 'undefined') {
        cleanParams[key] = value;
      }
    });
    
    const queryParams = new window.URLSearchParams(cleanParams).toString();
    const url = queryParams
      ? `${API_ENDPOINTS.USERS.LIST}?${queryParams}`
      : API_ENDPOINTS.USERS.LIST;
    return this.request(url);
  }

  /**
   * Get user by ID
   */
  async getUser(userId) {
    return this.request(API_ENDPOINTS.USERS.DETAIL(userId));
  }

  /**
   * Create user
   */
  async createUser(userData) {
    return this.request(API_ENDPOINTS.USERS.CREATE, {
      method: 'POST',
      body: userData,
    });
  }

  /**
   * Update user
   */
  async updateUser(userId, userData) {
    return this.request(API_ENDPOINTS.USERS.UPDATE(userId), {
      method: 'PUT',
      body: userData,
    });
  }

  /**
   * Block user
   */
  async blockUser(userId) {
    return this.request(API_ENDPOINTS.USERS.BLOCK(userId), {
      method: 'POST',
    });
  }

  /**
   * Unblock user
   */
  async unblockUser(userId) {
    return this.request(API_ENDPOINTS.USERS.UNBLOCK(userId), {
      method: 'POST',
    });
  }

  /**
   * Delete user
   */
  async deleteUser(userId) {
    return this.request(API_ENDPOINTS.USERS.DELETE(userId), {
      method: 'DELETE',
    });
  }

  // ========== KYC Methods ==========

  /**
   * Submit KYC application
   */
  async submitKYC(kycData) {
    return this.request(API_ENDPOINTS.KYC.SUBMIT, {
      method: 'POST',
      body: kycData,
    });
  }

  /**
   * Get KYC status
   */
  async getKYCStatus() {
    return this.request(API_ENDPOINTS.KYC.STATUS);
  }

  /**
   * Get KYC submissions
   */
  async getKYCSubmissions() {
    return this.request(API_ENDPOINTS.KYC.SUBMISSIONS);
  }

  /**
   * Get pending KYC applications (Admin only)
   */
  async getPendingKYC(limit = 100) {
    const url = `${API_ENDPOINTS.KYC.PENDING}?limit=${limit}`;
    return this.request(url);
  }

  /**
   * Get KYC details
   */
  async getKYCDetails(kycId) {
    return this.request(API_ENDPOINTS.KYC.DETAIL(kycId));
  }

  /**
   * Approve KYC (Admin only)
   */
  async approveKYC(kycId, adminNotes = null) {
    return this.request(API_ENDPOINTS.KYC.APPROVE(kycId), {
      method: 'POST',
      body: { admin_notes: adminNotes },
    });
  }

  /**
   * Reject KYC (Admin only)
   */
  async rejectKYC(kycId, reason, adminNotes = null) {
    return this.request(API_ENDPOINTS.KYC.REJECT(kycId), {
      method: 'POST',
      body: {
        reason,
        admin_notes: adminNotes,
      },
    });
  }

  // ========== Activities Methods ==========

  /**
   * Get activities feed
   */
  async getActivities(params = {}) {
    const { page = 1, limit = 50, user_id } = params;
    const queryParams = new window.URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });
    
    if (user_id) {
      queryParams.append('user_id', user_id.toString());
    }
    
    const url = `${API_ENDPOINTS.ACTIVITIES.LIST}?${queryParams.toString()}`;
    return this.request(url);
  }

  // ========== Elections Methods ==========

  /**
   * Create election
   */
  async createElection(electionData) {
    return this.request(API_ENDPOINTS.ELECTIONS.CREATE, {
      method: 'POST',
      body: JSON.stringify(electionData),
    });
  }

  /**
   * Get elections list
   */
  async getElections(params = {}) {
    const { page = 1, limit = 100, status, created_by } = params;
    const queryParams = new window.URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });
    
    if (status) {
      queryParams.append('status', status);
    }
    
    if (created_by) {
      queryParams.append('created_by', created_by.toString());
    }
    
    const url = `${API_ENDPOINTS.ELECTIONS.LIST}?${queryParams.toString()}`;
    return this.request(url);
  }

  /**
   * Get election by ID
   */
  async getElection(electionId) {
    return this.request(API_ENDPOINTS.ELECTIONS.DETAIL(electionId));
  }

  /**
   * Update election contract address
   */
  async updateElectionContract(electionId, contractAddress) {
    return this.request(API_ENDPOINTS.ELECTIONS.UPDATE_CONTRACT(electionId), {
      method: 'PATCH',
      body: JSON.stringify({ contract_address: contractAddress }),
    });
  }

  // ========== IPFS Methods ==========

  /**
   * Get IPFS status
   */
  async getIPFSStatus() {
    try {
      const response = await this.request(API_ENDPOINTS.IPFS.STATUS, {
        includeAuth: false, // IPFS status doesn't require auth
      });
      // Backend returns {connected: true/false, ...} directly
      // Ensure we return a consistent format
      return {
        success: true,
        connected: response?.connected === true,
        ...response,
      };
    } catch (error) {
      // Return default disconnected status if API fails
      return {
        success: false,
        connected: false,
        error: error.message || 'Failed to check IPFS status',
      };
    }
  }

  // ========== System Wallet Methods (SUPER_ADMIN only) ==========

  /**
   * Get system wallet info
   */
  async getSystemWallet() {
    return this.request(API_ENDPOINTS.WALLET.SYSTEM);
  }

  /**
   * Create system wallet (generate new or import)
   */
  async createSystemWallet(data = {}) {
    // Ensure we always send a valid object, even if empty
    const payload = data && typeof data === 'object' ? data : {};
    return this.request(API_ENDPOINTS.WALLET.SYSTEM_CREATE, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Get system wallet private key (for recovery)
   */
  async getSystemWalletPrivateKey() {
    return this.request(API_ENDPOINTS.WALLET.SYSTEM_PRIVATE_KEY);
  }

  /**
   * Delete system wallet (useful when encryption key changed)
   */
  async deleteSystemWallet() {
    return this.request(API_ENDPOINTS.WALLET.SYSTEM, {
      method: 'DELETE',
    });
  }

  // ========== Dashboard Methods ==========

  /**
   * Get dashboard statistics
   */
  async getDashboardStatistics() {
    return this.request(API_ENDPOINTS.DASHBOARD.STATISTICS);
  }
}

// Export singleton instance
export const apiService = new APIService();
export default apiService;

