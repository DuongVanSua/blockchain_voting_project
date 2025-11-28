import PropTypes from 'prop-types';
import './Card.css';

const Card = ({ children, className = '', variant = 'default', ...props }) => {
  const classes = `card card-${variant} ${className}`.trim();

  return (
    <div className={classes} {...props}>
      {children}
    </div>
  );
};

Card.propTypes = {
  children: PropTypes.node,
  className: PropTypes.string,
  variant: PropTypes.string,
};

export default Card;

