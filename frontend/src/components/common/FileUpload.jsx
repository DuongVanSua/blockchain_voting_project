import { useState, useRef } from 'react';
import PropTypes from 'prop-types';
import './FileUpload.css';

const FileUpload = ({ 
  label, 
  accept, 
  multiple = false, 
  onFileChange, 
  disabled = false, 
  required = false, 
  error,
  maxSize = 5 * 1024 * 1024, // Mặc định 5MB
  className = ''
}) => {
  const [files, setFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  // Helper: Format kích thước file
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const validateAndSetFiles = (newFiles) => {
    const validFiles = Array.from(newFiles).filter(file => {
      if (file.size > maxSize) {
        // eslint-disable-next-line no-alert
        window.alert(`File "${file.name}" quá lớn. Tối đa ${formatFileSize(maxSize)}.`);
        return false;
      }
      return true;
    });

    if (validFiles.length > 0) {
      // Nếu multiple: cộng dồn, nếu single: thay thế
      const updatedFiles = multiple ? [...files, ...validFiles] : validFiles;
      setFiles(updatedFiles);
      if (onFileChange) {
        onFileChange(multiple ? updatedFiles : updatedFiles[0]);
      }
    }
  };

  const handleChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFiles(e.target.files);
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
      validateAndSetFiles(e.dataTransfer.files);
    }
  };

  const removeFile = (index) => {
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);
    if (onFileChange) {
      onFileChange(multiple ? newFiles : (newFiles[0] || null));
    }
    // Reset input value để cho phép chọn lại file vừa xóa
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className={`file-upload-wrapper ${className}`}>
      {label && (
        <label className="file-upload-label">
          {label}
          {required && <span className="required-mark">*</span>}
        </label>
      )}

      <div
        className={`file-upload-area ${dragActive ? 'drag-active' : ''} ${error ? 'has-error' : ''} ${disabled ? 'disabled' : ''}`}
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
          className="file-upload-input"
        />
        
        <div className="file-upload-content">
          <div className="file-upload-icon">
            {/* SVG Cloud Upload Icon */}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <div className="file-upload-text">
            <span className="highlight">Nhấn để tải lên</span> hoặc kéo thả file vào đây
          </div>
          <div className="file-upload-hint">
            {accept ? `Hỗ trợ: ${accept.replace(/,/g, ', ')}` : 'Mọi định dạng'} 
            {' • '} 
            Tối đa {formatFileSize(maxSize)}
          </div>
        </div>
      </div>

      {/* File List Preview */}
      {files.length > 0 && (
        <div className="file-list">
          {files.map((file, index) => (
            <div key={`${file.name}-${index}`} className="file-item">
              <div className="file-info">
                <svg className="file-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path>
                  <polyline points="13 2 13 9 20 9"></polyline>
                </svg>
                <div className="file-details">
                  <span className="file-name">{file.name}</span>
                  <span className="file-size">{formatFileSize(file.size)}</span>
                </div>
              </div>
              <button
                type="button"
                className="file-remove-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile(index);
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
  className: PropTypes.string,
};

export default FileUpload;