import PropTypes from 'prop-types';
import './Radio.css';

const Radio = ({ label, name, value, checked, onChange, disabled, required, error }) => {
  return (
    <div className="radio-wrapper">
      <label className={`radio-label ${disabled ? 'disabled' : ''}`}>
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
        <span className="radio-custom" />
        {label && (
          <span className="radio-text">
            {label}
            {required && <span className="required">*</span>}
          </span>
        )}
      </label>
      {error && <span className="error-message">{error}</span>}
    </div>
  );
};

Radio.propTypes = {
  label: PropTypes.string,
  name: PropTypes.string,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  checked: PropTypes.bool,
  onChange: PropTypes.func,
  disabled: PropTypes.bool,
  required: PropTypes.bool,
  error: PropTypes.string,
};

export default Radio;

