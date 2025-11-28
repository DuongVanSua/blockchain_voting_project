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
            <Button size="large" variant="outline">
              Đăng ký
            </Button>
          </Link>
        </div>
      </div>

      <div className="landing-features">
        <div className="feature-card">
          <div className="feature-icon">🔒</div>
          <h3>Bảo mật</h3>
          <p>Mã hóa đầu-cuối và blockchain đảm bảo tính bảo mật</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">👁️</div>
          <h3>Minh bạch</h3>
          <p>Mọi giao dịch đều được ghi lại trên blockchain</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">✓</div>
          <h3>Có thể kiểm chứng</h3>
          <p>Bất kỳ ai cũng có thể xác minh kết quả bầu cử</p>
        </div>
      </div>
    </div>
  );
};

export default Landing;

