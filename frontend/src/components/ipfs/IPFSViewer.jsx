import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { ipfsService } from '../../services/ipfsService';
import Skeleton from '../common/Skeleton';
import Alert from '../common/Alert';
import './IPFSViewer.css';

const IPFSViewer = ({ hash, type = 'auto' }) => {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!hash) return;

    const fetchContent = async () => {
      setLoading(true);
      setError(null);
      try {
        if (type === 'json' || type === 'auto') {
          const result = await ipfsService.getJSON(hash);
          if (result.success) {
            setContent({ ...result, type: 'application/json' });
          } else {
            // Fallback to getFile
            const fileResult = await ipfsService.getFile(hash);
            if (fileResult.success) {
              setContent(fileResult);
            } else {
              setError(fileResult.error || 'Failed to load content');
            }
          }
        } else {
          const result = await ipfsService.getFile(hash);
          if (result.success) {
            setContent(result);
          } else {
            setError(result.error || 'Failed to load content');
          }
        }
      } catch (err) {
        setError(err.message || 'Failed to load content');
      } finally {
        setLoading(false);
      }
    };

    fetchContent();
  }, [hash, type]);

  if (!hash) {
    return <Alert variant="warning">No IPFS hash provided</Alert>;
  }

  if (loading) {
    return <Skeleton width="100%" height="200px" />;
  }

  if (error || !content || !content.success) {
    return <Alert variant="error">{error || content?.error || 'Failed to load content'}</Alert>;
  }

  const isImage = type === 'image' || (type === 'auto' && content?.blob?.type?.startsWith('image/'));
  const isJSON = type === 'json' || (type === 'auto' && content?.data);

  return (
    <div className="ipfs-viewer">
      {isImage && content.url && (
        <img src={content.url} alt="IPFS content" className="ipfs-image" />
      )}
      {isJSON && content.data && (
        <pre className="ipfs-json">{JSON.stringify(content.data, null, 2)}</pre>
      )}
      {!isImage && !isJSON && content.url && (
        <div className="ipfs-text">
          <a href={content.url} target="_blank" rel="noopener noreferrer">
            Xem file
          </a>
        </div>
      )}
    </div>
  );
};

IPFSViewer.propTypes = {
  hash: PropTypes.string,
  type: PropTypes.string,
};

export default IPFSViewer;

