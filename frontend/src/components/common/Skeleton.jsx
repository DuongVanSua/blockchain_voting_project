import PropTypes from 'prop-types';
import './Skeleton.css';

const Skeleton = ({ width, height, className = '' }) => {
  const style = {};
  if (width) style.width = width;
  if (height) style.height = height;

  return (
    <div 
      className={`skeleton ${className}`}
      style={style}
    />
  );
};

Skeleton.propTypes = {
  width: PropTypes.string,
  height: PropTypes.string,
  className: PropTypes.string,
};

export default Skeleton;

