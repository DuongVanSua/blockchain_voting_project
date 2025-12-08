import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { ipfsService } from '../../services/ipfsService';
import Skeleton from '../common/Skeleton';
import Alert from '../common/Alert';
import Button from '../common/Button';
import './IPFSViewer.css';

const IPFSViewer = ({ hash, type = 'auto', className = '' }) => {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    if (!hash) {
      setLoading(false);
      return;
    }

    const fetchContent = async () => {
      setLoading(true);
      setError(null);
      
      try {
        let result = { success: false };

        // Chiến lược: Thử lấy JSON trước, nếu không được thì lấy Blob/File
        if (type === 'json' || type === 'auto') {
          try {
            const jsonResult = await ipfsService.getJSON(hash);
            if (jsonResult && !jsonResult.error) {
              result = { success: true, data: jsonResult, type: 'json' };
            }
          } catch (e) {
            // Ignore JSON error, try file fallback
          }
        }

        // Fallback: Lấy dưới dạng File/Blob nếu chưa có kết quả JSON
        if (!result.success) {
          const fileResult = await ipfsService.getFile(hash);
          if (fileResult.success) {
            result = fileResult; // Cấu trúc: { success: true, url: 'blob:...', type: 'image/png'... }
          } else {
            throw new Error(fileResult.error || 'Không thể tải nội dung từ IPFS');
          }
        }

        if (isMounted) setContent(result);

      } catch (err) {
        if (isMounted) setError(err.message || 'Lỗi kết nối IPFS');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchContent();

    // Cleanup function: Revoke object URL để giải phóng bộ nhớ
    return () => {
      isMounted = false;
      if (content?.url) {
        window.URL.revokeObjectURL(content.url);
      }
    };
  }, [hash, type, content?.url]);

  // --- Render States ---

  if (!hash) return null;

  if (loading) {
    return <Skeleton width="100%" height="200px" className="ipfs-skeleton" />;
  }

  if (error) {
    return (
      <Alert variant="error" title="Lỗi tải IPFS">
        {error}. Kiểm tra lại mã Hash hoặc kết nối mạng.
      </Alert>
    );
  }

  // Xác định loại nội dung để hiển thị
  const isImage = type === 'image' || (content?.type?.startsWith('image/'));
  const isJSON = type === 'json' || (content?.type === 'json' || content?.data);

  return (
    <div className={`ipfs-viewer ${className}`}>
      {/* Case 1: Image */}
      {isImage && content.url && (
        <div className="ipfs-image-wrapper">
          <img src={content.url} alt={`IPFS: ${hash}`} loading="lazy" />
        </div>
      )}

      {/* Case 2: JSON Data */}
      {isJSON && content.data && (
        <div className="ipfs-json-wrapper">
          <div className="json-header">DATA JSON</div>
          <pre>{JSON.stringify(content.data, null, 2)}</pre>
        </div>
      )}

      {/* Case 3: Generic File (Download Link) */}
      {!isImage && !isJSON && content.url && (
        <div className="ipfs-file-wrapper">
          <div className="file-icon">📄</div>
          <div className="file-info">
            <span className="file-hash">{hash.slice(0, 20)}...</span>
            <span className="file-type">Unknown Format</span>
          </div>
          <a href={content.url} target="_blank" rel="noopener noreferrer" className="download-link">
            <Button variant="outline" size="small">Tải xuống</Button>
          </a>
        </div>
      )}
    </div>
  );
};

IPFSViewer.propTypes = {
  hash: PropTypes.string,
  type: PropTypes.oneOf(['auto', 'json', 'image', 'file']),
  className: PropTypes.string,
};

export default IPFSViewer;