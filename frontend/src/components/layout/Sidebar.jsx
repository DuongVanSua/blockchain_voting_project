import { Link, useLocation } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';
import './Sidebar.css';

const Sidebar = () => {
  const { user } = useAuthStore();
  const location = useLocation();

  if (!user) return null;

  const isActive = (path) => location.pathname === path;

  const voterMenu = [
    { path: '/voter/dashboard', label: 'Trang chủ', icon: '' },
    { path: '/voter/results', label: 'Kết quả', icon: '' },
    { path: '/voter/kyc', label: 'KYC', icon: '' },
  ];

  const adminMenu = [
    { path: '/admin/dashboard', label: 'Dashboard', icon: '' },
    { path: '/admin/users', label: 'Quản lý Cử tri', icon: '' },
    { path: '/admin/elections', label: 'Quản lý Bầu cử', icon: '' },
  ];

  const auditorMenu = [
    { path: '/auditor/console', label: 'Kiểm toán', icon: '' },
  ];

  const getMenu = () => {
    const role = user.role;
    
    // Admin and Super Admin share the same menu
    if (role === 'ADMIN' || role === 'SUPER_ADMIN') {
      return adminMenu;
    }
    
    if (role === 'VOTER') {
      return voterMenu;
    }
    
    if (role === 'AUDITOR') {
      return auditorMenu;
    }
    
    return [];
  };

  const menu = getMenu();

  if (menu.length === 0) return null;

  return (
    <aside className="sidebar">
      <nav className="sidebar-nav">
        {menu.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`sidebar-item ${isActive(item.path) ? 'active' : ''}`}
          >
            <span className="sidebar-icon">{item.icon}</span>
            <span className="sidebar-label">{item.label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;

