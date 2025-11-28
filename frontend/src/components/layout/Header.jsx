import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import useAuthStore from '../../store/useAuthStore';
import { useWallet } from '../../hooks/useWallet';
import Button from '../common/Button';
import './Header.css';

const Header = () => {
  const { isAuthenticated, user, logout } = useAuthStore();
  const wallet = useWallet();
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);
  
  // Safely get wallet info
  const address = wallet?.account || null;
  const isConnected = wallet?.isConnected || false;
  const disconnect = wallet?.disconnect || (() => {});

  const handleLogout = () => {
    logout();
    disconnect();
    navigate('/');
  };

  const getRoleNavigation = () => {
    if (!user) return null;
    
    const role = user.role;
    
    // Admin and Super Admin share the same navigation
    if (role === 'ADMIN' || role === 'SUPER_ADMIN') {
      return (
        <>
          <Link to="/admin/dashboard" className="nav-link">Dashboard</Link>
          <Link to="/admin/users" className="nav-link">Quản lý Cử tri</Link>
          <Link to="/admin/elections" className="nav-link">Quản lý Bầu cử</Link>
        </>
      );
    }
    
    if (role === 'VOTER') {
      return (
        <>
          <Link to="/voter/dashboard" className="nav-link">Trang chủ</Link>
          <Link to="/voter/results" className="nav-link">Kết quả</Link>
          <Link to="/voter/kyc" className="nav-link">KYC</Link>
        </>
      );
    }
    
    if (role === 'AUDITOR') {
      return (
        <Link to="/auditor/console" className="nav-link">Kiểm toán</Link>
      );
    }
    
    return null;
  };

  return (
    <header className="header">
      <div className="header-container">
        <Link to="/" className="header-logo">
          <span className="logo-icon"></span>
          <span className="logo-text">Blockchain Voting</span>
        </Link>

        <nav className="header-nav">
          {isAuthenticated ? (
            <>
              {getRoleNavigation()}
              <div className="header-user">
                <div className="wallet-info">
                  {isConnected && address && (
                    <span className="wallet-address">
                      {address.slice(0, 6)}...{address.slice(-4)}
                    </span>
                  )}
                </div>
                <div className="user-menu">
                  <button 
                    className="user-avatar"
                    onClick={() => setShowMenu(!showMenu)}
                  >
                    {user?.name?.charAt(0) || 'U'}
                  </button>
                  {showMenu && (
                    <div className="user-dropdown">
                      <div className="user-info">
                        <p className="user-name">{user?.name || 'User'}</p>
                        <p className="user-role">{user?.role || 'USER'}</p>
                      </div>
                      <button onClick={handleLogout} className="dropdown-item">
                        Đăng xuất
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="header-auth">
              <Link to="/auth/login">
                <Button variant="outline" size="small">Đăng nhập</Button>
              </Link>
              <Link to="/auth/register">
                <Button variant="primary" size="small">Đăng ký</Button>
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;

