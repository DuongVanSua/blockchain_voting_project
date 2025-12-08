import { Link } from 'react-router-dom';
import Button from '../../components/common/Button';
import './Landing.css';

const Landing = () => {
  return (
    <div className="landing">
      <div className="landing-hero">
        <h1>Hệ thống Bầu cử Phi tập trung</h1>
        <p className="landing-subtitle">Sử dụng công nghệ Blockchain để đảm bảo minh bạch và an toàn</p>
        <div className="landing-actions">
          <Link to="/auth/login">
            <Button size="large" variant="primary">
              Đăng nhập
            </Button>
          </Link>
          <Link to="/auth/register">
            <Button size="large" variant="outline" className="landing-register-btn">
              Đăng ký
            </Button>
          </Link>
        </div>
      </div>

      <div className="landing-features">
        <div className="feature-card">
          <div className="feature-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <h3>Bảo mật</h3>
          <p>Mã hóa đầu-cuối và blockchain đảm bảo tính bảo mật</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
              <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
              <line x1="12" y1="22.08" x2="12" y2="12"/>
            </svg>
          </div>
          <h3>Minh bạch</h3>
          <p>Mọi giao dịch đều được ghi lại trên blockchain</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <h3>Có thể kiểm chứng</h3>
          <p>Bất kỳ ai cũng có thể xác minh kết quả bầu cử</p>
        </div>
      </div>
    </div>
  );
};

export default Landing;

