import PropTypes from 'prop-types';
import './Textarea.css';

const Textarea = ({ 
  label, 
  value, 
  onChange, 
  placeholder, 
  rows = 4, 
  disabled = false, 
  required = false, 
  error,
  className = ''
}) => {
  return (
    <div className={`textarea-group ${className}`}>
      {label && (
        <label className="textarea-label">
          {label}
          {required && <span className="required-mark">*</span>}
        </label>
      )}
      
      <div className={`textarea-wrapper ${disabled ? 'disabled' : ''} ${error ? 'has-error' : ''}`}>
        <textarea
          className="textarea-field"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          rows={rows}
          disabled={disabled}
          required={required}
          aria-invalid={!!error}
        />
      </div>

      {error && <span className="textarea-error-message">{error}</span>}
    </div>
  );
};

Textarea.propTypes = {
  label: PropTypes.string,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string,
  rows: PropTypes.number,
  disabled: PropTypes.bool,
  required: PropTypes.bool,
  error: PropTypes.string,
  className: PropTypes.string,
};

export default Textarea;