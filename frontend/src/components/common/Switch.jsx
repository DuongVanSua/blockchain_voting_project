import PropTypes from 'prop-types';
import './Switch.css';

const Switch = ({ label, checked, onChange, disabled, required, error }) => {
  return (
    <div className="switch-wrapper">
      <label className={`switch-label ${disabled ? 'disabled' : ''}`}>
        <input
          type="checkbox"
          className="switch-input"
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          required={required}
        />
        <span className="switch-slider" />
        {label && (
          <span className="switch-text">
            {label}
            {required && <span className="required">*</span>}
          </span>
        )}
      </label>
      {error && <span className="error-message">{error}</span>}
    </div>
  );
};

Switch.propTypes = {
  label: PropTypes.string,
  checked: PropTypes.bool,
  onChange: PropTypes.func,
  disabled: PropTypes.bool,
  required: PropTypes.bool,
  error: PropTypes.string,
};

export default Switch;

