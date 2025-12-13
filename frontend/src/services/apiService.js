
import { API_ENDPOINTS } from '../config/api';

class APIService {
  constructor() {
    this.baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('api_token');
      if (!this.token) {
        const authStorage = localStorage.getItem('auth-storage');
        if (authStorage) {
          try {
            const parsed = JSON.parse(authStorage);
            if (parsed?.state?.token) {
              this.token = parsed.state.token;
              localStorage.setItem('api_token', this.token);
            }
          } catch (e) {
            console.warn('Failed to parse auth storage:', e);
          }
        }
      }
    } else {
      this.token = null;
    }
  }


  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem('api_token', token);
    } else {
      localStorage.removeItem('api_token');
    }
  }


  getToken() {
    if (!this.token) {
      this.token = localStorage.getItem('api_token');
    }
    return this.token;
  }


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

      let errorMessage = `HTTP error! status: ${response.status}`;

      if (data) {

        if (data.detail) {
          if (Array.isArray(data.detail)) {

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

          errorMessage = JSON.stringify(data);
        } else {
          errorMessage = String(data);
        }
      }


      const finalErrorMessage = typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage);
      throw new Error(finalErrorMessage);
    }

    return data;
  }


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


      if (import.meta.env.DEV && !response.ok) {
        console.error(`[API] Request failed: ${method} ${url} - ${response.status} ${response.statusText}`);
        if (response.status === 401) {
          console.error(`[API] 401 Unauthorized - Token may be missing or invalid`);
          console.error(`[API] Request headers:`, Object.keys(requestHeaders));
          console.error(`[API] Has Authorization header:`, !!requestHeaders.Authorization);
          
          if (typeof window !== 'undefined' && includeAuth) {
            const token = this.getToken();
            if (token) {
              console.warn(`[API] Token exists but request failed with 401. Token may be expired.`);
              this.setToken(null);
              localStorage.removeItem('api_token');
              
              const authStore = localStorage.getItem('auth-storage');
              if (authStore) {
                try {
                  const parsed = JSON.parse(authStore);
                  if (parsed?.state?.token) {
                    parsed.state.token = null;
                    parsed.state.isAuthenticated = false;
                    parsed.state.user = null;
                    localStorage.setItem('auth-storage', JSON.stringify(parsed));
                  }
                } catch (e) {
                  console.warn('Failed to update auth storage:', e);
                }
              }
              
              if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
                window.location.href = '/login';
              }
            }
          }
        }
      }

      return await this.handleResponse(response);
    } catch (error) {
      console.error('API request error:', error);

      if (error instanceof Error) {
        throw error;
      } else {
        const errorMsg = typeof error === 'string' ? error : JSON.stringify(error);
        throw new Error(errorMsg);
      }
    }
  }




  async register(userData) {
    return this.request(API_ENDPOINTS.AUTH.REGISTER, {
      method: 'POST',
      body: userData,
      includeAuth: false,
    });
  }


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


  async logout() {
    try {
      await this.request(API_ENDPOINTS.AUTH.LOGOUT, {
        method: 'POST',
      });
    } catch (error) {

      console.warn('Logout error:', error);
    } finally {
      this.setToken(null);
    }
  }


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


  async getCurrentUser() {
    return this.request(API_ENDPOINTS.AUTH.ME);
  }




  async getUsers(params = {}) {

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


  async getUser(userId) {
    return this.request(API_ENDPOINTS.USERS.DETAIL(userId));
  }


  async createUser(userData) {
    return this.request(API_ENDPOINTS.USERS.CREATE, {
      method: 'POST',
      body: userData,
    });
  }


  async updateUser(userId, userData) {
    return this.request(API_ENDPOINTS.USERS.UPDATE(userId), {
      method: 'PUT',
      body: userData,
    });
  }


  async blockUser(userId) {
    return this.request(API_ENDPOINTS.USERS.BLOCK(userId), {
      method: 'POST',
    });
  }


  async unblockUser(userId) {
    return this.request(API_ENDPOINTS.USERS.UNBLOCK(userId), {
      method: 'POST',
    });
  }


  async deleteUser(userId) {
    return this.request(API_ENDPOINTS.USERS.DELETE(userId), {
      method: 'DELETE',
    });
  }




  async submitKYC(kycData) {
    return this.request(API_ENDPOINTS.KYC.SUBMIT, {
      method: 'POST',
      body: kycData,
    });
  }


  async getKYCStatus() {
    return this.request(API_ENDPOINTS.KYC.STATUS);
  }


  async getKYCSubmissions() {
    return this.request(API_ENDPOINTS.KYC.SUBMISSIONS);
  }


  async getPendingKYC(limit = 100) {
    const url = `${API_ENDPOINTS.KYC.PENDING}?limit=${limit}`;
    return this.request(url);
  }


  async getKYCDetails(kycId) {
    return this.request(API_ENDPOINTS.KYC.DETAIL(kycId));
  }


  async approveKYC(kycId, adminNotes = null) {
    return this.request(API_ENDPOINTS.KYC.APPROVE(kycId), {
      method: 'POST',
      body: { admin_notes: adminNotes },
    });
  }


  async rejectKYC(kycId, reason, adminNotes = null) {
    return this.request(API_ENDPOINTS.KYC.REJECT(kycId), {
      method: 'POST',
      body: {
        reason,
        admin_notes: adminNotes,
      },
    });
  }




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




  async createElection(electionData) {
    return this.request(API_ENDPOINTS.ELECTIONS.CREATE, {
      method: 'POST',
      body: electionData,
    });
  }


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


  async getElection(electionId) {
    return this.request(API_ENDPOINTS.ELECTIONS.DETAIL(electionId));
  }


  async updateElectionContract(electionId, contractAddress) {
    return this.request(API_ENDPOINTS.ELECTIONS.UPDATE_CONTRACT(electionId), {
      method: 'PATCH',
      body: JSON.stringify({ contract_address: contractAddress }),
    });
  }

  async updateElectionIPFSHash(electionId, ipfsHash) {
    return this.request(API_ENDPOINTS.ELECTIONS.UPDATE_IPFS(electionId), {
      method: 'PATCH',
      body: JSON.stringify({ ipfs_hash: ipfsHash }),
    });
  }

  async upsertElectionIPFSByContract(contractAddress, ipfsHash) {
    return this.request(API_ENDPOINTS.ELECTIONS.UPSERT_IPFS_BY_CONTRACT(contractAddress), {
      method: 'POST',
      body: JSON.stringify({ ipfs_hash: ipfsHash }),
    });
  }

  async getElectionByContract(contractAddress) {
    return this.request(API_ENDPOINTS.ELECTIONS.BY_CONTRACT(contractAddress), {
      method: 'GET',
    });
  }

  async pauseElection(electionId) {
    return this.request(API_ENDPOINTS.ELECTIONS.PAUSE(electionId), {
      method: 'POST',
    });
  }

  async resumeElection(electionId) {
    return this.request(API_ENDPOINTS.ELECTIONS.RESUME(electionId), {
      method: 'POST',
    });
  }




  async getIPFSStatus() {
    try {
      const response = await this.request(API_ENDPOINTS.IPFS.STATUS, {
        includeAuth: false,
      });


      return {
        success: true,
        connected: response?.connected === true,
        ...response,
      };
    } catch (error) {

      return {
        success: false,
        connected: false,
        error: error.message || 'Failed to check IPFS status',
      };
    }
  }




  async getAdminWallet() {
    return {
      success: true,
      // Admin wallet from mnemonic: "test test test test test test test test test test test junk"
      wallet_address: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
      private_key: '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80'
    };
  }




  async getDashboardStatistics() {
    return this.request(API_ENDPOINTS.DASHBOARD.STATISTICS);
  }
}


export const apiService = new APIService();
export default apiService;

