import PropTypes from 'prop-types';
import './Alert.css';

const Alert = ({ 
  variant = 'info', 
  title, 
  children, 
  onClose, 
  className = '' 
}) => {
  return (
    <div className={`alert alert-${variant} ${className}`} role="alert">
      <div className="alert-content">
        {title && <h4 className="alert-title">{title}</h4>}
        <div className="alert-message">{children}</div>
      </div>
      
      {onClose && (
        <button 
          className="alert-close" 
          onClick={onClose}
          aria-label="Close alert"
        >
          ×
        </button>
      )}
    </div>
  );
};

Alert.propTypes = {
  variant: PropTypes.oneOf(['info', 'success', 'warning', 'error']),
  title: PropTypes.string,
  children: PropTypes.node,
  onClose: PropTypes.func,
  className: PropTypes.string,
};

export default Alert;