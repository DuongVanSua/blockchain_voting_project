import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Alert from '../../components/common/Alert';
import { toast } from 'react-hot-toast';
import './ForgotPassword.css';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Validation
  const validate = () => {
    const newErrors = {};
    
    if (!email.trim()) {
      newErrors.email = 'Vui lòng nhập email';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        newErrors.email = 'Email không hợp lệ';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const value = e.target.value;
    setEmail(value);
    // Clear error when user types
    if (errors.email) {
      setErrors({ ...errors, email: null });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validate()) {
      return;
    }
    
    setIsLoading(true);
    setErrors({});

    try {
      // TODO: Implement forgot password API endpoint
      // const response = await apiService.forgotPassword(email);
      
      // Simulate API call for now
      await new Promise(resolve => window.setTimeout(resolve, 1500));
      
      setIsSubmitted(true);
      toast.success('Yêu cầu đặt lại mật khẩu đã được gửi!');
    } catch (err) {
      setErrors({ submit: err.message || 'Đã xảy ra lỗi' });
      toast.error(err.message || 'Đã xảy ra lỗi');
    } finally {
      setIsLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="forgot-password-page">
        <div className="forgot-password-container">
          <Card className="forgot-password-card">
            <div className="forgot-password-header">
              <h1>Kiểm tra email của bạn</h1>
              <p className="forgot-password-subtitle">
                Chúng tôi đã gửi hướng dẫn đặt lại mật khẩu đến email của bạn
              </p>
            </div>

            <div className="forgot-password-success">
              <div className="success-icon">
                <svg
                  width="64"
                  height="64"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <p className="success-message">
                Email đã được gửi đến <strong>{email}</strong>
              </p>
              <p className="success-hint">
                Vui lòng kiểm tra hộp thư đến và làm theo hướng dẫn để đặt lại mật khẩu.
                Nếu không thấy email, hãy kiểm tra thư mục spam.
              </p>
            </div>

            <div className="forgot-password-footer">
              <p className="back-to-login">
                <Link to="/auth/login">Quay lại đăng nhập</Link>
              </p>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="forgot-password-page">
      <div className="forgot-password-container">
        <Card className="forgot-password-card">
          <div className="forgot-password-header">
            <h1>Quên mật khẩu</h1>
            <p className="forgot-password-subtitle">
              Nhập email của bạn và chúng tôi sẽ gửi hướng dẫn đặt lại mật khẩu
            </p>
          </div>

          <form onSubmit={handleSubmit} className="forgot-password-form">
            <div className="form-group">
              <label className="form-label">
                Email <span className="required">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={handleChange}
                placeholder="Nhập email của bạn"
                className={`form-input ${errors.email ? 'form-input-error' : ''}`}
                disabled={isLoading}
                autoComplete="email"
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            {errors.submit && (
              <Alert variant="error">{errors.submit}</Alert>
            )}

            <Button
              type="submit"
              variant="primary"
              size="large"
              disabled={isLoading}
              className="forgot-password-button"
            >
              {isLoading ? 'Đang gửi...' : 'Gửi yêu cầu'}
            </Button>
          </form>

          <div className="forgot-password-footer">
            <p className="back-to-login">
              Nhớ mật khẩu? <Link to="/auth/login">Đăng nhập</Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default ForgotPassword;

