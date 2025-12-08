import PropTypes from 'prop-types';
import './Radio.css';

const Radio = ({ 
  label, 
  name, 
  value, 
  checked, 
  onChange, 
  disabled = false, 
  required = false, 
  error,
  className = ''
}) => {
  return (
    <div className={`radio-wrapper ${className}`}>
      <label className={`radio-label ${disabled ? 'disabled' : ''} ${error ? 'has-error' : ''}`}>
        <input
          type="radio"
          className="radio-input"
          name={name}
          value={value}
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          required={required}
        />
        
        {/* Custom Radio Circle */}
        <span className="radio-custom">
          <span className="radio-dot" />
        </span>

        {label && (
          <span className="radio-text">
            {label}
            {required && <span className="required-mark">*</span>}
          </span>
        )}
      </label>
      
      {error && <span className="error-message">{error}</span>}
    </div>
  );
};

Radio.propTypes = {
  label: PropTypes.node,
  name: PropTypes.string,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  checked: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  required: PropTypes.bool,
  error: PropTypes.string,
  className: PropTypes.string,
};

export default Radio;