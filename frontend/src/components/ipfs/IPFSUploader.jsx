import { useState } from 'react';
import PropTypes from 'prop-types';
import { ipfsService } from '../../services/ipfsService';
import FileUpload from '../common/FileUpload';
import Button from '../common/Button';
import ProgressBar from '../common/ProgressBar';
import Alert from '../common/Alert';
import './IPFSUploader.css';

const IPFSUploader = ({ onUploadComplete, accept, label = 'Upload to IPFS' }) => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [hash, setHash] = useState(null);
  const [error, setError] = useState(null);

  const handleFileChange = (selectedFile) => {
    setFile(selectedFile);
    setError(null);
    setHash(null);
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Vui lòng chọn file');
      return;
    }

    setUploading(true);
    setProgress(0);
    setError(null);

    try {
      // Simulate progress
      const progressInterval = window.setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) {
            window.clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const result = await ipfsService.uploadFile(file);
      
      window.clearInterval(progressInterval);
      setProgress(100);
      setHash(result.hash);

      if (onUploadComplete) {
        onUploadComplete(result);
      }
    } catch (err) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="ipfs-uploader">
      <FileUpload
        label={label}
        accept={accept}
        onFileChange={handleFileChange}
        disabled={uploading}
      />

      {file && !hash && (
        <div className="upload-actions">
          <Button
            variant="primary"
            onClick={handleUpload}
            disabled={uploading}
          >
            {uploading ? 'Đang upload...' : 'Upload lên IPFS'}
          </Button>
        </div>
      )}

      {uploading && (
        <div className="upload-progress">
          <ProgressBar value={progress} label="Uploading..." />
        </div>
      )}

      {hash && (
        <Alert variant="success" title="Upload thành công!">
          <div className="ipfs-hash">
            <strong>IPFS Hash:</strong>
            <code>{hash}</code>
            <Button
              variant="outline"
              size="small"
              onClick={() => {
                if (window.navigator && window.navigator.clipboard) {
                  window.navigator.clipboard.writeText(hash);
                }
              }}
            >
              Copy
            </Button>
          </div>
        </Alert>
      )}

      {error && (
        <Alert variant="error" title="Lỗi">
          {error}
        </Alert>
      )}
    </div>
  );
};

IPFSUploader.propTypes = {
  onUploadComplete: PropTypes.func,
  accept: PropTypes.string,
  label: PropTypes.string,
};

export default IPFSUploader;

