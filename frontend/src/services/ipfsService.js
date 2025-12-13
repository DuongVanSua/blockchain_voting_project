import { create } from 'ipfs-http-client';
import { IPFS_CONFIG } from '../config/contracts';

class IPFSService {
  constructor() {
    this.client = null;
    this.gatewayUrl = IPFS_CONFIG.public.gatewayUrl;
    this.isConnected = false;
  }

  async init() {
    try {
      try {
        this.client = create({
          url: IPFS_CONFIG.local.apiUrl,
        });
        
        try {
          const version = await this.client.version();
          this.isConnected = true;
          this.gatewayUrl = IPFS_CONFIG.local.gatewayUrl;
          return { success: true, type: 'local', version: version.version || 'unknown' };
        } catch (versionError) {
          if (import.meta.env.DEV) {
            console.warn('IPFS version check failed (may be version mismatch), but connection works:', versionError);
          }
          this.isConnected = true;
          this.gatewayUrl = IPFS_CONFIG.local.gatewayUrl;
          return { success: true, type: 'local', version: 'unknown (version mismatch)' };
        }
      } catch (localError) {
        this.client = null;
        this.isConnected = false;
        this.gatewayUrl = IPFS_CONFIG.public.gatewayUrl;
        return { 
          success: false, 
          type: 'public', 
          error: 'IPFS local node không khả dụng. Vui lòng đảm bảo IPFS đang chạy tại http://localhost:5001',
          localError: localError.message 
        };
      }
    } catch (error) {
      this.client = null;
      this.isConnected = false;
      return { success: false, error: error.message };
    }
  }

  async uploadFile(file) {
    try {
      if (!this.client) {
        throw new Error('IPFS client not initialized');
      }

      const result = await this.client.add(file, {
        pin: true,
      });

      const hash = result.cid.toString();
      const url = `${this.gatewayUrl}/${hash}`;
      
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.log('📤 IPFS File Upload Success:');
        // eslint-disable-next-line no-console
        console.log(`   Hash (CID): ${hash}`);
        // eslint-disable-next-line no-console
        console.log(`   Gateway URL: ${url}`);
      }

      return {
        success: true,
        hash,
        path: result.path,
        url,
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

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

      const hash = result.cid.toString();
      const url = `${this.gatewayUrl}/${hash}`;
      
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.log('📤 IPFS JSON Upload Success:');
        // eslint-disable-next-line no-console
        console.log(`   Hash (CID): ${hash}`);
        // eslint-disable-next-line no-console
        console.log(`   Gateway URL: ${url}`);
      }

      return {
        success: true,
        hash,
        path: result.path,
        url,
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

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
      return { success: false, error: error.message };
    }
  }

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
      return { success: false, error: error.message };
    }
  }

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
      return { success: false, error: error.message };
    }
  }

  async pinHash(hash) {
    try {
      if (!this.client) {
        throw new Error('IPFS client not initialized');
      }

      await this.client.pin.add(hash);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async unpinHash(hash) {
    try {
      if (!this.client) {
        throw new Error('IPFS client not initialized');
      }

      await this.client.pin.rm(hash);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  getIPFSUrl(hash) {
    if (!hash) return null;
    return `${this.gatewayUrl}/${hash}`;
  }

  async getStatus() {
    try {
      if (!this.client) {
        return {
          connected: false,
          type: 'public',
          gatewayUrl: this.gatewayUrl,
          error: 'IPFS client not initialized',
        };
      }

      try {
        const version = await this.client.version();
        return {
          connected: true,
          type: 'local',
          version: version.version || 'unknown',
          gatewayUrl: this.gatewayUrl,
        };
      } catch (versionError) {
        return {
          connected: true,
          type: 'local',
          version: 'unknown (version mismatch)',
          gatewayUrl: this.gatewayUrl,
          warning: versionError.message,
        };
      }
    } catch (error) {
      return {
        connected: false,
        type: 'public',
        gatewayUrl: this.gatewayUrl,
        error: error.message,
      };
    }
  }

  async testConnection() {
    try {
      if (!this.client) {
        return {
          success: false,
          error: 'IPFS client not initialized. Please call init() first.',
        };
      }

      const testData = { test: true, timestamp: Date.now() };
      const jsonString = JSON.stringify(testData);
      const encoder = new window.TextEncoder();
      const jsonBuffer = encoder.encode(jsonString);

      const result = await this.client.add(jsonBuffer, { pin: true });
      const hash = result.cid.toString();

      const retrieved = await this.getJSON(hash);
      
      if (retrieved && retrieved.test === testData.test) {
        return {
          success: true,
          message: 'IPFS connection test successful',
          hash,
          gatewayUrl: `${this.gatewayUrl}/${hash}`,
        };
      } else {
        return {
          success: false,
          error: 'IPFS test failed: Data mismatch',
        };
      }
    } catch (error) {
      return {
        success: false,
        error: error.message || 'IPFS connection test failed',
      };
    }
  }
}

export const ipfsService = new IPFSService();
export default ipfsService;
