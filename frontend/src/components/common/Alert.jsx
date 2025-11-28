import PropTypes from 'prop-types';
import './Alert.css';

const Alert = ({ variant = 'info', title, children, onClose, className = '' }) => {
  return (
    <div className={`alert alert-${variant} ${className}`}>
      <div className="alert-content">
        {title && <div className="alert-title">{title}</div>}
        <div className="alert-message">{children}</div>
      </div>
      {onClose && (
        <button className="alert-close" onClick={onClose}>
          ×
        </button>
      )}
    </div>
  );
};

Alert.propTypes = {
  variant: PropTypes.string,
  title: PropTypes.string,
  children: PropTypes.node,
  onClose: PropTypes.func,
  className: PropTypes.string,
};

export default Alert;

