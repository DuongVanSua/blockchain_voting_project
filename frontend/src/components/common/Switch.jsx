import PropTypes from 'prop-types';
import './Switch.css';

const Switch = ({ 
  label, 
  checked = false, 
  onChange, 
  disabled = false, 
  required = false, 
  error,
  className = '' 
}) => {
  return (
    <div className={`switch-wrapper ${className}`}>
      <label className={`switch-label ${disabled ? 'disabled' : ''} ${error ? 'has-error' : ''}`}>
        <input
          type="checkbox"
          className="switch-input"
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          required={required}
          role="switch"
          aria-checked={checked}
        />
        
        {/* Slider Track & Thumb */}
        <span className="switch-slider">
          <span className="switch-thumb" />
        </span>

        {label && (
          <span className="switch-text">
            {label}
            {required && <span className="required-mark">*</span>}
          </span>
        )}
      </label>
      
      {error && <span className="switch-error-message">{error}</span>}
    </div>
  );
};

Switch.propTypes = {
  label: PropTypes.node,
  checked: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  required: PropTypes.bool,
  error: PropTypes.string,
  className: PropTypes.string,
};

export default Switch;