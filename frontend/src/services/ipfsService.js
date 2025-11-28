import { create } from 'ipfs-http-client';
import { IPFS_CONFIG } from '../config/contracts';

class IPFSService {
  constructor() {
    this.client = null;
    this.gatewayUrl = IPFS_CONFIG.public.gatewayUrl;
    this.isConnected = false;
  }

  /**
   * Initialize IPFS client
   */
  async init() {
    try {
      // Try to connect to local IPFS node first
      try {
        this.client = create({
          url: IPFS_CONFIG.local.apiUrl,
        });
        
        // Test connection
        const version = await this.client.version();
        this.isConnected = true;
        this.gatewayUrl = IPFS_CONFIG.local.gatewayUrl;
        // Connection successful - no need to log in production
        return { success: true, type: 'local', version: version.version };
      } catch (localError) {
        console.warn('Local IPFS node not available, using public gateway');
        // Fallback to public gateway
        this.isConnected = false;
        this.gatewayUrl = IPFS_CONFIG.public.gatewayUrl;
        return { success: true, type: 'public' };
      }
    } catch (error) {
      console.error('IPFS initialization error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Upload file to IPFS
   */
  async uploadFile(file) {
    try {
      if (!this.client) {
        throw new Error('IPFS client not initialized');
      }

      const result = await this.client.add(file, {
        pin: true,
      });

      return {
        success: true,
        hash: result.cid.toString(),
        path: result.path,
        url: `${this.gatewayUrl}/${result.cid.toString()}`,
      };
    } catch (error) {
      console.error('IPFS upload error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Upload JSON data to IPFS
   */
  async uploadJSON(data) {
    try {
      if (!this.client) {
        throw new Error('IPFS client not initialized');
      }

      const jsonString = JSON.stringify(data);
      const encoder = new window.TextEncoder();
      const jsonBuffer = encoder.encode(jsonString);

      const result = await this.client.add(jsonBuffer, {
        pin: true,
      });

      return {
        success: true,
        hash: result.cid.toString(),
        path: result.path,
        url: `${this.gatewayUrl}/${result.cid.toString()}`,
      };
    } catch (error) {
      console.error('IPFS JSON upload error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Upload multiple files
   */
  async uploadFiles(files) {
    try {
      if (!this.client) {
        throw new Error('IPFS client not initialized');
      }

      const results = [];
      for (const file of files) {
        const result = await this.uploadFile(file);
        if (result.success) {
          results.push(result);
        }
      }

      return { success: true, results };
    } catch (error) {
      console.error('IPFS multiple upload error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get file from IPFS
   */
  async getFile(hash) {
    try {
      const url = `${this.gatewayUrl}/${hash}`;
      const response = await window.fetch(url);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch file: ${response.statusText}`);
      }

      const blob = await response.blob();
      return {
        success: true,
        blob,
        url,
      };
    } catch (error) {
      console.error('IPFS get file error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get JSON data from IPFS
   */
  async getJSON(hash) {
    try {
      const url = `${this.gatewayUrl}/${hash}`;
      const response = await window.fetch(url);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch JSON: ${response.statusText}`);
      }

      const data = await response.json();
      return {
        success: true,
        data,
        url,
      };
    } catch (error) {
      console.error('IPFS get JSON error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Pin a hash
   */
  async pinHash(hash) {
    try {
      if (!this.client) {
        throw new Error('IPFS client not initialized');
      }

      await this.client.pin.add(hash);
      return { success: true };
    } catch (error) {
      console.error('IPFS pin error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Unpin a hash
   */
  async unpinHash(hash) {
    try {
      if (!this.client) {
        throw new Error('IPFS client not initialized');
      }

      await this.client.pin.rm(hash);
      return { success: true };
    } catch (error) {
      console.error('IPFS unpin error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get IPFS URL from hash
   */
  getIPFSUrl(hash) {
    if (!hash) return null;
    return `${this.gatewayUrl}/${hash}`;
  }

  /**
   * Get status
   */
  async getStatus() {
    try {
      if (!this.client) {
        return {
          connected: false,
          type: 'public',
          gatewayUrl: this.gatewayUrl,
        };
      }

      const version = await this.client.version();
      return {
        connected: true,
        type: 'local',
        version: version.version,
        gatewayUrl: this.gatewayUrl,
      };
    } catch (error) {
      return {
        connected: false,
        type: 'public',
        gatewayUrl: this.gatewayUrl,
        error: error.message,
      };
    }
  }
}

// Export singleton instance
export const ipfsService = new IPFSService();
export default ipfsService;

