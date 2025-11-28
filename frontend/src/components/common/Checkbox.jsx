import PropTypes from 'prop-types';
import './Checkbox.css';

const Checkbox = ({ label, checked, onChange, disabled, required, error }) => {
  return (
    <div className="checkbox-wrapper">
      <label className={`checkbox-label ${disabled ? 'disabled' : ''}`}>
        <input
          type="checkbox"
          className="checkbox-input"
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          required={required}
        />
        <span className="checkbox-custom" />
        {label && (
          <span className="checkbox-text">
            {typeof label === 'string' ? label : label}
            {required && <span className="required">*</span>}
          </span>
        )}
      </label>
      {error && <span className="error-message">{error}</span>}
    </div>
  );
};

Checkbox.propTypes = {
  label: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
  checked: PropTypes.bool,
  onChange: PropTypes.func,
  disabled: PropTypes.bool,
  required: PropTypes.bool,
  error: PropTypes.string,
};

export default Checkbox;

