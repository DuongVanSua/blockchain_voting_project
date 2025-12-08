import { Link } from 'react-router-dom';
import './Footer.css';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-content">
          {/* Brand Section */}
          <div className="footer-section brand-section">
            <h4 className="footer-title">Hệ thống Bầu cử Blockchain</h4>
            <p className="footer-desc">
              Nền tảng bầu cử minh bạch, an toàn và có thể kiểm chứng trên nền tảng Ethereum.
            </p>
          </div>

          {/* Links Section */}
          <div className="footer-section">
            <h4 className="footer-title">Điều hướng</h4>
            <ul className="footer-links">
              <li><Link to="/">Trang chủ</Link></li>
              <li><Link to="/voter/dashboard">Bỏ phiếu</Link></li>
              <li><Link to="/voter/results">Kết quả</Link></li>
            </ul>
          </div>

          {/* Account Section */}
          <div className="footer-section">
            <h4 className="footer-title">Tài khoản</h4>
            <ul className="footer-links">
              <li><Link to="/auth/login">Đăng nhập</Link></li>
              <li><Link to="/auth/register">Đăng ký cử tri</Link></li>
              <li><Link to="/admin/login">Quản trị viên</Link></li>
            </ul>
          </div>

          {/* Support Section */}
          <div className="footer-section">
            <h4 className="footer-title">Hỗ trợ</h4>
            <ul className="footer-links">
              <li><a href="#">Hướng dẫn sử dụng</a></li>
              <li><a href="#">Câu hỏi thường gặp</a></li>
              <li><a href="#">Liên hệ</a></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>&copy; {currentYear} Blockchain Voting System. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;