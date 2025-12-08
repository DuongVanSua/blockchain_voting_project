import PropTypes from 'prop-types';
import './Skeleton.css';

const Skeleton = ({ 
  width, 
  height, 
  variant = 'text', // text, rectangular, circular
  className = '',
  style = {}
}) => {
  
  // Merge inline styles
  const styles = {
    width,
    height,
    ...style
  };

  return (
    <div 
      className={`skeleton skeleton-${variant} ${className}`}
      style={styles}
      aria-hidden="true" // Ẩn với trình đọc màn hình vì chỉ là placeholder
    />
  );
};

Skeleton.propTypes = {
  width: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  height: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  variant: PropTypes.oneOf(['text', 'rectangular', 'circular']),
  className: PropTypes.string,
  style: PropTypes.object,
};

export default Skeleton;