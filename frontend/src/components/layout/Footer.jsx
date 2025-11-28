import './Footer.css';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-content">
          <div className="footer-section">
            <h4>Hệ thống Bầu cử Blockchain</h4>
            <p>Nền tảng bầu cử minh bạch, an toàn và có thể kiểm chứng</p>
          </div>
          <div className="footer-section">
            <h4>Liên kết</h4>
            <ul>
              <li><a href="/">Trang chủ</a></li>
              <li><a href="/auth/login">Đăng nhập</a></li>
              <li><a href="/auth/register">Đăng ký</a></li>
            </ul>
          </div>
          <div className="footer-section">
            <h4>Hỗ trợ</h4>
            <ul>
              <li><a href="#">Hướng dẫn</a></li>
              <li><a href="#">FAQ</a></li>
              <li><a href="#">Liên hệ</a></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; 2024 Blockchain Voting System. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

