"""
IPFS Service for uploading, downloading, and managing files on IPFS
"""
import logging
import json
from typing import Optional, Dict, Any, BinaryIO
from pathlib import Path
from api.config import settings

logger = logging.getLogger(__name__)

# Try to import ipfshttpclient, but don't fail if not available
try:
    import ipfshttpclient
    IPFS_AVAILABLE = True
except ImportError:
    IPFS_AVAILABLE = False
    logger.warning("ipfshttpclient not available. IPFS features will be disabled.")
    ipfshttpclient = None


class IPFSService:
    """Service for interacting with IPFS node"""
    
    def __init__(self):
        self.api_url = settings.IPFS_API_URL
        self.gateway_url = settings.IPFS_GATEWAY_URL
        self.client: Optional[ipfshttpclient.Client] = None
        self._connect()
    
    def _connect(self):
        """Connect to IPFS node"""
        if not IPFS_AVAILABLE:
            logger.warning("ipfshttpclient not installed. IPFS features disabled.")
            self.client = None
            return
        
        try:
            # ipfshttpclient 0.8.0a2 requires MultiAddr format
            # Convert http://127.0.0.1:5001 or http://localhost:5001 to /ip4/127.0.0.1/tcp/5001
            if self.api_url.startswith("http://"):
                # Extract host and port from http://host:port
                url_parts = self.api_url.replace("http://", "").split(":")
                if len(url_parts) == 2:
                    host = url_parts[0]
                    port = url_parts[1]
                    # Convert localhost to 127.0.0.1 (MultiAddr doesn't support localhost)
                    if host == "localhost":
                        host = "127.0.0.1"
                    # Use MultiAddr format
                    multiaddr_url = f"/ip4/{host}/tcp/{port}"
                else:
                    # Fallback: try to parse without port
                    host = url_parts[0] if url_parts else "127.0.0.1"
                    if host == "localhost":
                        host = "127.0.0.1"
                    multiaddr_url = f"/ip4/{host}/tcp/5001"  # Default port
            elif self.api_url.startswith("https://"):
                # Extract host and port from https://host:port
                url_parts = self.api_url.replace("https://", "").split(":")
                if len(url_parts) == 2:
                    host = url_parts[0]
                    port = url_parts[1]
                    # Convert localhost to 127.0.0.1
                    if host == "localhost":
                        host = "127.0.0.1"
                    # Use MultiAddr format with https
                    multiaddr_url = f"/ip4/{host}/tcp/{port}/https"
                else:
                    host = url_parts[0] if url_parts else "127.0.0.1"
                    if host == "localhost":
                        host = "127.0.0.1"
                    multiaddr_url = f"/ip4/{host}/tcp/5001/https"
            else:
                # Already in correct format (MultiAddr)
                multiaddr_url = self.api_url
            
            self.client = ipfshttpclient.connect(multiaddr_url)
            # Test connection
            version = self.client.version()
            logger.info(f"Connected to IPFS node: {version['Version']}")
        except Exception as e:
            logger.warning(f"Failed to connect to IPFS node at {self.api_url} (multiaddr: {multiaddr_url if 'multiaddr_url' in locals() else 'N/A'}): {e}")
            logger.warning("IPFS operations will fail until node is available")
            self.client = None
    
    def is_connected(self) -> bool:
        """Check if IPFS client is connected"""
        if not IPFS_AVAILABLE or not self.client:
            return False
        try:
            self.client.version()
            return True
        except Exception:
            self.client = None
            return False
    
    def upload_file(self, file_data: bytes, filename: Optional[str] = None, pin: bool = True) -> Dict[str, Any]:
        """
        Upload file to IPFS
        
        Args:
            file_data: File content as bytes
            filename: Optional filename
            pin: Whether to pin the file (default: True)
        
        Returns:
            Dict with 'success', 'hash', 'path', 'url' keys
        """
        if not self.is_connected():
            return {
                "success": False,
                "error": "IPFS node not connected. Please ensure IPFS Desktop is running."
            }
        
        try:
            # Add file to IPFS
            result = self.client.add_bytes(file_data)
            
            # Pin if requested
            if pin:
                try:
                    self.client.pin.add(result)
                except Exception as pin_error:
                    logger.warning(f"Failed to pin file {result}: {pin_error}")
            
            return {
                "success": True,
                "hash": result,
                "path": result,
                "url": f"{self.gateway_url}{result}"
            }
        except Exception as e:
            logger.error(f"IPFS upload error: {e}", exc_info=True)
            return {
                "success": False,
                "error": str(e)
            }
    
    def upload_json(self, data: Dict[str, Any], pin: bool = True) -> Dict[str, Any]:
        """
        Upload JSON data to IPFS
        
        Args:
            data: Dictionary to upload as JSON
            pin: Whether to pin the file (default: True)
        
        Returns:
            Dict with 'success', 'hash', 'path', 'url' keys
        """
        try:
            json_bytes = json.dumps(data, ensure_ascii=False).encode('utf-8')
            return self.upload_file(json_bytes, filename="data.json", pin=pin)
        except Exception as e:
            logger.error(f"IPFS JSON upload error: {e}", exc_info=True)
            return {
                "success": False,
                "error": str(e)
            }
    
    def get_file(self, hash: str) -> Dict[str, Any]:
        """
        Get file from IPFS
        
        Args:
            hash: IPFS hash (CID)
        
        Returns:
            Dict with 'success', 'data' (bytes), 'url' keys
        """
        if not self.is_connected():
            return {
                "success": False,
                "error": "IPFS node not connected"
            }
        
        try:
            # Get file content
            file_data = self.client.cat(hash)
            
            return {
                "success": True,
                "data": file_data,
                "url": f"{self.gateway_url}{hash}"
            }
        except Exception as e:
            logger.error(f"IPFS get file error: {e}", exc_info=True)
            return {
                "success": False,
                "error": str(e)
            }
    
    def get_json(self, hash: str) -> Dict[str, Any]:
        """
        Get JSON data from IPFS
        
        Args:
            hash: IPFS hash (CID)
        
        Returns:
            Dict with 'success', 'data' (dict), 'url' keys
        """
        file_result = self.get_file(hash)
        if not file_result.get("success"):
            return file_result
        
        try:
            json_data = json.loads(file_result["data"].decode('utf-8'))
            return {
                "success": True,
                "data": json_data,
                "url": file_result["url"]
            }
        except Exception as e:
            logger.error(f"IPFS get JSON error: {e}", exc_info=True)
            return {
                "success": False,
                "error": f"Failed to parse JSON: {str(e)}"
            }
    
    def pin_hash(self, hash: str) -> Dict[str, Any]:
        """
        Pin a hash to keep it in IPFS
        
        Args:
            hash: IPFS hash (CID)
        
        Returns:
            Dict with 'success' key
        """
        if not self.is_connected():
            return {
                "success": False,
                "error": "IPFS node not connected"
            }
        
        try:
            self.client.pin.add(hash)
            return {"success": True}
        except Exception as e:
            logger.error(f"IPFS pin error: {e}", exc_info=True)
            return {
                "success": False,
                "error": str(e)
            }
    
    def unpin_hash(self, hash: str) -> Dict[str, Any]:
        """
        Unpin a hash
        
        Args:
            hash: IPFS hash (CID)
        
        Returns:
            Dict with 'success' key
        """
        if not self.is_connected():
            return {
                "success": False,
                "error": "IPFS node not connected"
            }
        
        try:
            self.client.pin.rm(hash)
            return {"success": True}
        except Exception as e:
            logger.error(f"IPFS unpin error: {e}", exc_info=True)
            return {
                "success": False,
                "error": str(e)
            }
    
    def get_status(self) -> Dict[str, Any]:
        """
        Get IPFS node status
        
        Returns:
            Dict with connection status and version info
        """
        if not self.is_connected():
            return {
                "connected": False,
                "api_url": self.api_url,
                "gateway_url": self.gateway_url
            }
        
        try:
            version = self.client.version()
            id_info = self.client.id()
            return {
                "connected": True,
                "version": version.get("Version"),
                "api_url": self.api_url,
                "gateway_url": self.gateway_url,
                "peer_id": id_info.get("ID"),
                "addresses": id_info.get("Addresses", [])
            }
        except Exception as e:
            logger.error(f"IPFS status error: {e}", exc_info=True)
            return {
                "connected": False,
                "error": str(e),
                "api_url": self.api_url,
                "gateway_url": self.gateway_url
            }


# Singleton instance
ipfs_service = IPFSService()

