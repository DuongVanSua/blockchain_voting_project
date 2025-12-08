import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Checkbox from '../../components/common/Checkbox';
import Alert from '../../components/common/Alert';
import { toast } from 'react-hot-toast';
import './Login.css';

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const validate = () => {
    const newErrors = {};
    
    if (!formData.email.trim()) {
      newErrors.email = 'Vui lòng nhập email';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        newErrors.email = 'Email không hợp lệ';
      }
    }
    
    if (!formData.password) {
      newErrors.password = 'Vui lòng nhập mật khẩu';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Mật khẩu phải có ít nhất 6 ký tự';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (field) => (e) => {
    const value = field === 'rememberMe' ? e.target.checked : e.target.value;
    setFormData({ ...formData, [field]: value });
    if (errors[field]) {
      setErrors({ ...errors, [field]: null });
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
      const result = await login(formData.email, formData.password);
      if (result.success) {
        toast.success('Đăng nhập thành công!');
        
        if (formData.rememberMe) {
          localStorage.setItem('rememberEmail', formData.email);
        } else {
          localStorage.removeItem('rememberEmail');
        }
        
        window.setTimeout(() => {
          const role = result.user.role;
          if (role === 'ADMIN' || role === 'SUPER_ADMIN') {
            navigate('/admin/dashboard');
          } else if (role === 'VOTER') {
            navigate('/voter/dashboard');
          } else if (role === 'AUDITOR') {
            navigate('/auditor/console');
          } else {
            navigate('/');
          }
        }, 500);
      } else {
        setErrors({ submit: result.error || 'Đăng nhập thất bại' });
        toast.error(result.error || 'Đăng nhập thất bại');
      }
    } catch (err) {
      setErrors({ submit: err.message || 'Đã xảy ra lỗi' });
      toast.error(err.message || 'Đã xảy ra lỗi');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const rememberedEmail = localStorage.getItem('rememberEmail');
    if (rememberedEmail) {
      setFormData(prev => ({ ...prev, email: rememberedEmail, rememberMe: true }));
    }
  }, []);

  return (
    <div className="login-page">
      <div className="login-container">
        <Card className="login-card">
          <div className="login-header">
            <h1>Đăng nhập</h1>
            <p className="login-subtitle">Chào mừng trở lại!</p>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label className="form-label">
                Email <span className="required">*</span>
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={handleChange('email')}
                placeholder="Nhập email của bạn"
                className={`form-input ${errors.email ? 'form-input-error' : ''}`}
                disabled={isLoading}
                autoComplete="email"
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">
                Mật khẩu <span className="required">*</span>
              </label>
              <div className="password-input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={handleChange('password')}
                  placeholder="Nhập mật khẩu"
                  className={`form-input ${errors.password ? 'form-input-error' : ''}`}
                  disabled={isLoading}
                  autoComplete="off"
                  data-lpignore="true"
                  data-form-type="other"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex="-1"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              {errors.password && <span className="form-error">{errors.password}</span>}
            </div>

            <div className="login-options">
              <Checkbox
                checked={formData.rememberMe}
                onChange={handleChange('rememberMe')}
                label="Ghi nhớ đăng nhập"
                disabled={isLoading}
              />
              <Link to="/auth/forgot-password" className="forgot-password-link">
                Quên mật khẩu?
              </Link>
            </div>

            {errors.submit && (
              <Alert variant="error">{errors.submit}</Alert>
            )}

            <Button
              type="submit"
              variant="primary"
              size="large"
              disabled={isLoading}
              className="login-button"
            >
              {isLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </Button>
          </form>

          <div className="login-divider">
            <span>hoặc</span>
          </div>

          <div className="login-footer">
            <p className="register-link">
              Chưa có tài khoản? <Link to="/auth/register">Đăng ký ngay</Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Login;
