import { useState } from 'react';
import PropTypes from 'prop-types';
import './Input.css';

const Input = ({
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  error,
  required = false,
  disabled = false,
  className = '',
  rightIcon,
  ...props
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const inputType = type === 'password' && showPassword ? 'text' : type;

  return (
    <div className={`input-group ${className}`}>
      {label && (
        <label className="input-label">
          {label}
          {required && <span className="required">*</span>}
        </label>
      )}
      <div className="input-wrapper">
        <input
          type={inputType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          className={`input ${error ? 'input-error' : ''}`}
          {...props}
        />
        {type === 'password' && (
          <button
            type="button"
            className="input-icon"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? 'Ẩn' : 'Hiện'}
          </button>
        )}
        {rightIcon && <div className="input-icon">{rightIcon}</div>}
      </div>
      {error && <span className="input-error-message">{error}</span>}
    </div>
  );
};

Input.propTypes = {
  label: PropTypes.string,
  type: PropTypes.string,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onChange: PropTypes.func,
  placeholder: PropTypes.string,
  error: PropTypes.string,
  required: PropTypes.bool,
  disabled: PropTypes.bool,
  className: PropTypes.string,
  rightIcon: PropTypes.node,
};

export default Input;

