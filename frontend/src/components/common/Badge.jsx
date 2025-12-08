import PropTypes from 'prop-types';
import './Badge.css';

const Badge = ({ children, variant = 'default', size = 'medium' }) => {
  return (
    <span className={`badge badge-${variant} badge-${size}`}>
      {children}
    </span>
  );
};

Badge.propTypes = {
  children: PropTypes.node.isRequired,
  // Giới hạn các giá trị hợp lệ để tránh lỗi style
  variant: PropTypes.oneOf(['default', 'primary', 'success', 'warning', 'error', 'info', 'neutral']),
  size: PropTypes.oneOf(['small', 'medium', 'large']),
};

export default Badge;