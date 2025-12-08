import PropTypes from 'prop-types';
import './Card.css';

const Card = ({ 
  children, 
  className = '', 
  variant = 'default', 
  hoverable = false, // Thêm prop để bật/tắt hiệu ứng hover
  ...props 
}) => {
  // Tạo chuỗi class gọn gàng
  const classes = `
    card 
    card-${variant} 
    ${hoverable ? 'card-hoverable' : ''} 
    ${className}
  `.trim();

  return (
    <div className={classes} {...props}>
      {children}
    </div>
  );
};

Card.propTypes = {
  children: PropTypes.node,
  className: PropTypes.string,
  // Giới hạn các kiểu thẻ
  variant: PropTypes.oneOf(['default', 'outlined', 'elevated', 'flat']),
  hoverable: PropTypes.bool,
};

export default Card;