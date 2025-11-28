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
      const error = data?.detail || data?.error || data || `HTTP error! status: ${response.status}`;
      throw new Error(error);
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
          console.debug(`[API] Request to ${url} with token: ${token.substring(0, 20)}...`);
          console.debug(`[API] Authorization header:`, requestHeaders.Authorization ? `${requestHeaders.Authorization.substring(0, 30)}...` : 'MISSING');
        }
      }
    }

    try {
      const response = await fetch(url, config);
      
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
      throw error;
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
    const queryParams = new URLSearchParams(params).toString();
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
}

// Export singleton instance
export const apiService = new APIService();
export default apiService;

