import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useState } from 'react';
import useAuthStore from '../../store/useAuthStore';
import { useWallet } from '../../hooks/useWallet';
import { useAppStore } from '../../store/useAppStore';
import Button from '../common/Button';
import Logo from '../common/Logo';
import './Header.css';

const Header = () => {
  const { isAuthenticated, user, logout } = useAuthStore();
  const { user: appUser } = useAppStore();
  const wallet = useWallet();
  const navigate = useNavigate();
  const location = useLocation();
  const [showMenu, setShowMenu] = useState(false);
  // Admin wallet from mnemonic: "test test test test test test test test test test test junk"
  const ADMIN_WALLET_ADDRESS = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';

  const getDisplayAddress = () => {
    if (!user) return null;
    
    if (user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN') {
      return ADMIN_WALLET_ADDRESS;
    }
    
    if (user?.role === 'VOTER') {
      if (wallet?.account && wallet?.isConnected) {
        return wallet.account;
      }
      if (appUser?.wallet?.address && appUser?.wallet?.status === 'connected') {
        return appUser.wallet.address;
      }
      return null;
    }
    
    return null;
  };

  const address = getDisplayAddress();
  const isConnected = !!address || wallet?.isConnected || false;
  const disconnect = wallet?.disconnect || (() => {});


  const isActive = (path) => {
    if (path === '/voter/dashboard' || path === '/admin/dashboard') {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  const handleLogout = async () => {
    disconnect();
    await logout();
    navigate('/');
  };

  const getRoleNavigation = () => {
    if (!user) return null;

    const role = user.role;


    if (role === 'ADMIN' || role === 'SUPER_ADMIN') {
      return (
        <>
          <Link
            to="/admin/dashboard"
            className={`nav-link ${isActive('/admin/dashboard') ? 'active' : ''}`}
          >
            Dashboard
          </Link>
          <Link
            to="/admin/users"
            className={`nav-link ${isActive('/admin/users') ? 'active' : ''}`}
          >
            Quản lý Cử tri
          </Link>
          <Link
            to="/admin/elections"
            className={`nav-link ${isActive('/admin/elections') ? 'active' : ''}`}
          >
            Quản lý Bầu cử
          </Link>
        </>
      );
    }

    if (role === 'VOTER') {
      return (
        <>
          <Link
            to="/voter/dashboard"
            className={`nav-link ${isActive('/voter/dashboard') ? 'active' : ''}`}
          >
            TRANG CHỦ
          </Link>
          <Link
            to="/voter/results"
            className={`nav-link ${isActive('/voter/results') ? 'active' : ''}`}
          >
            KẾT QUẢ
          </Link>
          <Link
            to="/voter/kyc"
            className={`nav-link ${isActive('/voter/kyc') ? 'active' : ''}`}
          >
            KYC
          </Link>
        </>
      );
    }

    if (role === 'AUDITOR') {
      return (
        <Link
          to="/auditor/console"
          className={`nav-link ${isActive('/auditor/console') ? 'active' : ''}`}
        >
          Kiểm toán
        </Link>
      );
    }

    return null;
  };

  return (
    <header className="header">
      <div className="header-container">
        <Link to="/" className="header-logo">
          <Logo size={32} className="header-logo-icon" />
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

