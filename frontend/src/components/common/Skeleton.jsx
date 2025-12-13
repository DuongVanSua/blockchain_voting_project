import PropTypes from 'prop-types';
import './Skeleton.css';

const Skeleton = ({
  width,
  height,
  variant = 'text',
  className = '',
  style = {}
}) => {


  const styles = {
    width,
    height,
    ...style
  };

  return (
    <div
      className={`skeleton skeleton-${variant} ${className}`}
      style={styles}
      aria-hidden="true"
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