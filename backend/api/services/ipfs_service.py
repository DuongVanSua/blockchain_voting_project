import logging
import json
from typing import Optional, Dict, Any, BinaryIO
from api.config import settings

logger = logging.getLogger(__name__)

try:
    import ipfshttpclient
    IPFS_AVAILABLE = True
except ImportError:
    IPFS_AVAILABLE = False
    logger.warning("ipfshttpclient not available. IPFS features will be disabled.")
    ipfshttpclient = None


class IPFSService:
    def __init__(self):
        self.api_url = settings.IPFS_API_URL
        self.gateway_url = settings.IPFS_GATEWAY_URL
        self.client: Optional[ipfshttpclient.Client] = None
        self._connect()
    
    def _connect(self):
        if not IPFS_AVAILABLE:
            logger.warning("ipfshttpclient not installed. IPFS features disabled.")
            self.client = None
            return
        
        try:
            if self.api_url.startswith("http://"):
                url_parts = self.api_url.replace("http://", "").split(":")
                if len(url_parts) == 2:
                    host = url_parts[0]
                    port = url_parts[1]
                    if host == "localhost":
                        host = "127.0.0.1"
                    multiaddr_url = f"/ip4/{host}/tcp/{port}"
                else:
                    host = url_parts[0] if url_parts else "127.0.0.1"
                    if host == "localhost":
                        host = "127.0.0.1"
                    multiaddr_url = f"/ip4/{host}/tcp/5001"
            elif self.api_url.startswith("https://"):
                url_parts = self.api_url.replace("https://", "").split(":")
                if len(url_parts) == 2:
                    host = url_parts[0]
                    port = url_parts[1]
                    if host == "localhost":
                        host = "127.0.0.1"
                    multiaddr_url = f"/ip4/{host}/tcp/{port}/https"
                else:
                    host = url_parts[0] if url_parts else "127.0.0.1"
                    if host == "localhost":
                        host = "127.0.0.1"
                    multiaddr_url = f"/ip4/{host}/tcp/5001/https"
            else:
                multiaddr_url = self.api_url
            
            self.client = ipfshttpclient.connect(multiaddr_url)
            try:
                version = self.client.version()
                logger.info(f"Connected to IPFS node: {version.get('Version', 'unknown')}")
            except Exception as ver_error:
                logger.warning(f"Could not get IPFS version (may be version mismatch): {ver_error}")
            logger.info(f"IPFS API URL: {self.api_url}")
            logger.info(f"IPFS Gateway URL: {settings.IPFS_GATEWAY_URL}")
        except Exception as e:
            logger.warning(f"Failed to connect to IPFS node at {self.api_url} (multiaddr: {multiaddr_url if 'multiaddr_url' in locals() else 'N/A'}): {e}")
            logger.warning("IPFS operations will fail until node is available")
            self.client = None
    
    def is_connected(self) -> bool:
        if not IPFS_AVAILABLE or not self.client:
            return False
        try:
            self.client.version()
            return True
        except Exception:
            self.client = None
            return False
    
    def upload_file(self, file_data: bytes, filename: Optional[str] = None, pin: bool = True) -> Dict[str, Any]:
        if not self.is_connected():
            return {
                "success": False,
                "error": "IPFS node not connected. Please ensure IPFS Desktop is running."
            }
        
        try:
            result = self.client.add_bytes(file_data)
            
            if pin:
                try:
                    self.client.pin.add(result)
                except Exception as pin_error:
                    logger.warning(f"Failed to pin file {result}: {pin_error}")
            
            ipfs_hash = result
            logger.info(f"File uploaded to IPFS successfully")
            logger.info(f"IPFS Hash (CID): {ipfs_hash}")
            logger.info(f"IPFS Gateway URL: {self.gateway_url}{ipfs_hash}")
            
            return {
                "success": True,
                "hash": ipfs_hash,
                "path": result,
                "url": f"{self.gateway_url}{ipfs_hash}"
            }
        except Exception as e:
            logger.error(f"IPFS upload error: {e}", exc_info=True)
            return {
                "success": False,
                "error": str(e)
            }
    
    def upload_json(self, data: Dict[str, Any], pin: bool = True) -> Dict[str, Any]:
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
        if not self.is_connected():
            return {
                "success": False,
                "error": "IPFS node not connected"
            }
        
        try:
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


ipfs_service = IPFSService()

