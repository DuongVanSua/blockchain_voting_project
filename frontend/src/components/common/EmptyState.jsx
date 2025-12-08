import PropTypes from 'prop-types';
import './EmptyState.css';

const EmptyState = ({ 
  icon, 
  title, 
  description, 
  action, 
  children 
}) => {
  return (
    <div className="empty-state">
      {icon && (
        <div className="empty-state-icon-wrapper">
          {icon}
        </div>
      )}
      
      <div className="empty-state-content">
        {title && <h3 className="empty-state-title">{title}</h3>}
        {description && <p className="empty-state-description">{description}</p>}
      </div>

      {(children || action) && (
        <div className="empty-state-actions">
          {children}
          {action}
        </div>
      )}
    </div>
  );
};

EmptyState.propTypes = {
  // Icon có thể là string (emoji) hoặc React Node (SVG/Component)
  icon: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
  title: PropTypes.string,
  description: PropTypes.string,
  action: PropTypes.node,
  children: PropTypes.node,
};

export default EmptyState;