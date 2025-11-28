import { Navigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import useAuthStore from '../../store/useAuthStore';

const ProtectedRoute = ({ children, requiredRole = null }) => {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" replace />;
  }

  if (requiredRole) {
    // Check if user has required role
    const userRole = user?.role;
    const hasAccess = 
      userRole === requiredRole ||
      (requiredRole === 'ADMIN' && (userRole === 'ADMIN' || userRole === 'SUPER_ADMIN'));
    
    if (!hasAccess) {
      // Redirect based on user role
      if (userRole === 'ADMIN' || userRole === 'SUPER_ADMIN') {
        return <Navigate to="/admin/dashboard" replace />;
      }
      if (userRole === 'VOTER') {
        return <Navigate to="/voter/dashboard" replace />;
      }
      if (userRole === 'AUDITOR') {
        return <Navigate to="/auditor/console" replace />;
      }
      return <Navigate to="/" replace />;
    }
  }

  return children;
};

ProtectedRoute.propTypes = {
  children: PropTypes.node.isRequired,
  requiredRole: PropTypes.string,
};

export default ProtectedRoute;

