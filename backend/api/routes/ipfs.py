"""
IPFS API endpoints
"""
import logging
from fastapi import APIRouter, UploadFile, File, HTTPException, status, Depends
from fastapi.responses import JSONResponse
from typing import Optional, Dict, Any
from api.services.ipfs_service import ipfs_service
from api.middleware.auth import get_current_user
from api.models.user import User

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/ipfs", tags=["IPFS"])


@router.get("/status")
async def get_ipfs_status():
    """Get IPFS node connection status"""
    status_info = ipfs_service.get_status()
    return status_info


@router.post("/upload/file")
async def upload_file(
    file: UploadFile = File(...),
    pin: bool = True,
    current_user: User = Depends(get_current_user)
):
    """
    Upload a file to IPFS
    
    - **file**: File to upload
    - **pin**: Whether to pin the file (default: True)
    """
    try:
        # Read file content
        file_data = await file.read()
        
        # Upload to IPFS
        result = ipfs_service.upload_file(
            file_data=file_data,
            filename=file.filename,
            pin=pin
        )
        
        if not result.get("success"):
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=result.get("error", "Failed to upload file to IPFS")
            )
        
        return {
            "success": True,
            "hash": result["hash"],
            "path": result["path"],
            "url": result["url"],
            "filename": file.filename
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"File upload error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Upload failed: {str(e)}"
        )


@router.post("/upload/json")
async def upload_json(
    data: Dict[str, Any],
    pin: bool = True,
    current_user: User = Depends(get_current_user)
):
    """
    Upload JSON data to IPFS
    
    - **data**: JSON object to upload
    - **pin**: Whether to pin the file (default: True)
    """
    try:
        result = ipfs_service.upload_json(data=data, pin=pin)
        
        if not result.get("success"):
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=result.get("error", "Failed to upload JSON to IPFS")
            )
        
        return {
            "success": True,
            "hash": result["hash"],
            "path": result["path"],
            "url": result["url"]
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"JSON upload error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Upload failed: {str(e)}"
        )


@router.get("/file/{hash}")
async def get_file(hash: str):
    """
    Get file from IPFS by hash
    
    - **hash**: IPFS hash (CID)
    """
    try:
        result = ipfs_service.get_file(hash)
        
        if not result.get("success"):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=result.get("error", "File not found")
            )
        
        # Return file data as response
        from fastapi.responses import Response
        return Response(
            content=result["data"],
            media_type="application/octet-stream",
            headers={
                "X-IPFS-Hash": hash,
                "X-IPFS-URL": result["url"]
            }
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get file error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get file: {str(e)}"
        )


@router.get("/json/{hash}")
async def get_json(hash: str):
    """
    Get JSON data from IPFS by hash
    
    - **hash**: IPFS hash (CID)
    """
    try:
        result = ipfs_service.get_json(hash)
        
        if not result.get("success"):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=result.get("error", "JSON not found or invalid")
            )
        
        return {
            "success": True,
            "data": result["data"],
            "url": result["url"]
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get JSON error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get JSON: {str(e)}"
        )


@router.post("/pin/{hash}")
async def pin_hash(
    hash: str,
    current_user: User = Depends(get_current_user)
):
    """
    Pin a hash to keep it in IPFS
    
    - **hash**: IPFS hash (CID) to pin
    """
    try:
        result = ipfs_service.pin_hash(hash)
        
        if not result.get("success"):
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=result.get("error", "Failed to pin hash")
            )
        
        return {"success": True, "hash": hash}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Pin hash error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to pin hash: {str(e)}"
        )


@router.delete("/pin/{hash}")
async def unpin_hash(
    hash: str,
    current_user: User = Depends(get_current_user)
):
    """
    Unpin a hash from IPFS
    
    - **hash**: IPFS hash (CID) to unpin
    """
    try:
        result = ipfs_service.unpin_hash(hash)
        
        if not result.get("success"):
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=result.get("error", "Failed to unpin hash")
            )
        
        return {"success": True, "hash": hash}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unpin hash error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to unpin hash: {str(e)}"
        )

