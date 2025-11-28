import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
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
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Validation
  const validate = () => {
    const newErrors = {};
    
    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Vui lòng nhập email';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        newErrors.email = 'Email không hợp lệ';
      }
    }
    
    // Password validation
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
    // Clear error when user types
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
        
        // Store remember me preference
        if (formData.rememberMe) {
          localStorage.setItem('rememberEmail', formData.email);
        } else {
          localStorage.removeItem('rememberEmail');
        }
        
        // Redirect based on role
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

  // Load remembered email on mount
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
            <Input
              label="Email"
              type="email"
              value={formData.email}
              onChange={handleChange('email')}
              placeholder="Nhập email của bạn"
              error={errors.email}
              required
              disabled={isLoading}
              autoComplete="email"
            />

            <div className="password-input-wrapper">
              <Input
                label="Mật khẩu"
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={handleChange('password')}
                placeholder="Nhập mật khẩu"
                error={errors.password}
                required
                disabled={isLoading}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? 'Ẩn' : 'Hiện'}
              </button>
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

          {/* Demo Accounts Info */}
          <div className="demo-accounts">
            <details className="demo-details">
              <summary>Tài khoản demo</summary>
              <div className="demo-list">
                <div className="demo-item">
                  <strong>Admin:</strong> admin@example.com / admin123
                </div>
                <div className="demo-item">
                  <strong>Voter:</strong> voter@example.com / voter123
                </div>
                <div className="demo-item">
                  <strong>Auditor:</strong> auditor@example.com / auditor123
                </div>
              </div>
            </details>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Login;

