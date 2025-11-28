import PropTypes from 'prop-types';
import './EmptyState.css';

const EmptyState = ({ icon, title, description, action, children }) => {
  return (
    <div className="empty-state">
      {icon && <div className="empty-state-icon">{icon}</div>}
      {title && <h3 className="empty-state-title">{title}</h3>}
      {description && <p className="empty-state-description">{description}</p>}
      {children && <div className="empty-state-action">{children}</div>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
};

EmptyState.propTypes = {
  icon: PropTypes.string,
  title: PropTypes.string,
  description: PropTypes.string,
  action: PropTypes.node,
  children: PropTypes.node,
};

export default EmptyState;

