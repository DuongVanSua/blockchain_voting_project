import PropTypes from 'prop-types';
import './Checkbox.css';

const Checkbox = ({ 
  label, 
  checked = false, 
  onChange, 
  disabled = false, 
  required = false, 
  error,
  className = ''
}) => {
  return (
    <div className={`checkbox-wrapper ${className}`}>
      <label className={`checkbox-label ${disabled ? 'disabled' : ''} ${error ? 'has-error' : ''}`}>
        <input
          type="checkbox"
          className="checkbox-input"
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          required={required}
        />
        
        {/* Custom Box */}
        <span className="checkbox-custom">
          {/* SVG Checkmark icon */}
          <svg viewBox="0 0 24 24" className="checkbox-icon">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>

        {label && (
          <span className="checkbox-text">
            {label}
            {required && <span className="required-mark">*</span>}
          </span>
        )}
      </label>
      
      {error && <span className="error-message">{error}</span>}
    </div>
  );
};

Checkbox.propTypes = {
  label: PropTypes.node,
  checked: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  required: PropTypes.bool,
  error: PropTypes.string,
  className: PropTypes.string,
};

export default Checkbox;