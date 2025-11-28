import { useState, useRef } from 'react';
import PropTypes from 'prop-types';
import './FileUpload.css';

const FileUpload = ({ 
  label, 
  accept, 
  multiple = false, 
  onFileChange, 
  disabled, 
  required,
  error,
  maxSize = 5 * 1024 * 1024, // 5MB default
}) => {
  const [files, setFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const handleFiles = (fileList) => {
    const validFiles = Array.from(fileList).filter(file => {
      if (file.size > maxSize) {
        if (typeof window !== 'undefined' && window.alert) {
          window.alert(`File ${file.name} is too large. Maximum size is ${maxSize / 1024 / 1024}MB`);
        }
        return false;
      }
      return true;
    });

    setFiles(validFiles);
    if (onFileChange) {
      onFileChange(multiple ? validFiles : validFiles[0]);
    }
  };

  const handleChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="file-upload-wrapper">
      {label && (
        <label className="file-upload-label">
          {label}
          {required && <span className="required">*</span>}
        </label>
      )}
      <div
        className={`file-upload-area ${dragActive ? 'drag-active' : ''} ${error ? 'error' : ''} ${disabled ? 'disabled' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => !disabled && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleChange}
          disabled={disabled}
          required={required}
          className="file-upload-input"
        />
        <div className="file-upload-content">
          <div className="file-upload-icon">📁</div>
          <p className="file-upload-text">
            Kéo thả file vào đây hoặc <span className="file-upload-link">chọn file</span>
          </p>
          <p className="file-upload-hint">
            {accept && `Định dạng: ${accept}`} • Tối đa {formatFileSize(maxSize)}
          </p>
        </div>
      </div>
      {files.length > 0 && (
        <div className="file-list">
          {files.map((file, index) => (
            <div key={index} className="file-item">
              <span className="file-name">{file.name}</span>
              <span className="file-size">{formatFileSize(file.size)}</span>
              <button
                className="file-remove"
                onClick={(e) => {
                  e.stopPropagation();
                  const newFiles = files.filter((_, i) => i !== index);
                  setFiles(newFiles);
                  if (onFileChange) {
                    onFileChange(multiple ? newFiles : newFiles[0] || null);
                  }
                }}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
      {error && <span className="error-message">{error}</span>}
    </div>
  );
};

FileUpload.propTypes = {
  label: PropTypes.string,
  accept: PropTypes.string,
  multiple: PropTypes.bool,
  onFileChange: PropTypes.func,
  disabled: PropTypes.bool,
  required: PropTypes.bool,
  error: PropTypes.string,
  maxSize: PropTypes.number,
};

export default FileUpload;

