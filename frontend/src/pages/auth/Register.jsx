import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';
import useAppStore from '../../store/useAppStore';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Card from '../../components/common/Card';
import Checkbox from '../../components/common/Checkbox';
import Alert from '../../components/common/Alert';
import { toast } from 'react-hot-toast';
import './Register.css';

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuthStore();
  const { addUser } = useAppStore();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    agreeToTerms: false,
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Password strength calculation
  const getPasswordStrength = (password) => {
    if (!password) return { strength: 0, label: '', color: '' };
    
    let strength = 0;
    if (password.length >= 6) strength++;
    if (password.length >= 8) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[^a-zA-Z\d]/.test(password)) strength++;
    
    const levels = [
      { label: 'Rất yếu', color: 'var(--error)' },
      { label: 'Yếu', color: 'var(--error)' },
      { label: 'Trung bình', color: 'var(--warning)' },
      { label: 'Mạnh', color: 'var(--secondary)' },
      { label: 'Rất mạnh', color: 'var(--secondary)' },
    ];
    
    return levels[Math.min(strength - 1, 4)] || levels[0];
  };

  const passwordStrength = getPasswordStrength(formData.password);

  // Validation
  const validate = () => {
    const newErrors = {};
    
    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Vui lòng nhập họ tên';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Họ tên phải có ít nhất 2 ký tự';
    }
    
    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Vui lòng nhập email';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        newErrors.email = 'Email không hợp lệ';
      }
    }
    
    // Phone validation
    if (!formData.phone.trim()) {
      newErrors.phone = 'Vui lòng nhập số điện thoại';
    } else {
      const phoneRegex = /^[0-9]{10,11}$/;
      const cleanPhone = formData.phone.replace(/\s/g, '');
      if (!phoneRegex.test(cleanPhone)) {
        newErrors.phone = 'Số điện thoại không hợp lệ (10-11 số)';
      }
    }
    
    // Password validation
    if (!formData.password) {
      newErrors.password = 'Vui lòng nhập mật khẩu';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Mật khẩu phải có ít nhất 6 ký tự';
    }
    
    // Confirm password validation
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Vui lòng xác nhận mật khẩu';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Mật khẩu xác nhận không khớp';
    }
    
    // Terms agreement
    if (!formData.agreeToTerms) {
      newErrors.agreeToTerms = 'Vui lòng đồng ý với điều khoản';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (field) => (e) => {
    const value = field === 'agreeToTerms' ? e.target.checked : e.target.value;
    setFormData({ ...formData, [field]: value });
    // Clear error when user types
    if (errors[field]) {
      setErrors({ ...errors, [field]: null });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validate()) {
      toast.error('Vui lòng kiểm tra lại thông tin');
      return;
    }
    
    setIsLoading(true);
    setErrors({});

    try {
      const result = await register(
        formData.name,
        formData.email,
        formData.phone,
        formData.password
      );
      
      if (result.success) {
        toast.success('Đăng ký thành công!');
        
        // Add to global users list
        addUser({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          role: 'VOTER',
        });
        
        // Redirect to wallet onboarding
        window.setTimeout(() => {
          navigate('/auth/wallet-onboarding');
        }, 500);
      } else {
        setErrors({ submit: result.error || 'Đăng ký thất bại' });
        toast.error(result.error || 'Đăng ký thất bại');
      }
    } catch (err) {
      setErrors({ submit: err.message || 'Đã xảy ra lỗi' });
      toast.error(err.message || 'Đã xảy ra lỗi');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="register-page">
      <div className="register-container">
        <Card className="register-card">
          <div className="register-header">
            <h1>Đăng ký</h1>
            <p className="register-subtitle">Tạo tài khoản mới để tham gia bầu cử</p>
          </div>

          <form onSubmit={handleSubmit} className="register-form">
            <Input
              label="Họ tên đầy đủ"
              value={formData.name}
              onChange={handleChange('name')}
              placeholder="Nhập họ tên đầy đủ"
              error={errors.name}
              required
              disabled={isLoading}
              autoComplete="name"
            />

            <Input
              label="Email"
              type="email"
              value={formData.email}
              onChange={handleChange('email')}
              placeholder="Nhập email"
              error={errors.email}
              required
              disabled={isLoading}
              autoComplete="email"
            />

            <Input
              label="Số điện thoại"
              type="tel"
              value={formData.phone}
              onChange={handleChange('phone')}
              placeholder="Nhập số điện thoại (10-11 số)"
              error={errors.phone}
              required
              disabled={isLoading}
              autoComplete="tel"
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
                autoComplete="new-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? '👁️' : '👁️‍🗨️'}
              </button>
            </div>

            {/* Password Strength Indicator */}
            {formData.password && (
              <div className="password-strength">
                <div className="strength-bar">
                  <div
                    className="strength-fill"
                    style={{
                      width: `${(passwordStrength.strength + 1) * 20}%`,
                      backgroundColor: passwordStrength.color,
                    }}
                  />
                </div>
                <span className="strength-label" style={{ color: passwordStrength.color }}>
                  {passwordStrength.label}
                </span>
              </div>
            )}

            <div className="password-input-wrapper">
              <Input
                label="Xác nhận mật khẩu"
                type={showConfirmPassword ? 'text' : 'password'}
                value={formData.confirmPassword}
                onChange={handleChange('confirmPassword')}
                placeholder="Nhập lại mật khẩu"
                error={errors.confirmPassword}
                required
                disabled={isLoading}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                tabIndex={-1}
              >
                {showConfirmPassword ? '👁️' : '👁️‍🗨️'}
              </button>
            </div>

            {formData.confirmPassword && formData.password === formData.confirmPassword && (
              <div className="password-match">
                ✓ Mật khẩu khớp
              </div>
            )}

            <div className="terms-agreement">
              <Checkbox
                checked={formData.agreeToTerms}
                onChange={handleChange('agreeToTerms')}
                label={
                  <>
                    Tôi đồng ý với{' '}
                    <Link to="/terms" target="_blank">
                      Điều khoản sử dụng
                    </Link>{' '}
                    và{' '}
                    <Link to="/privacy" target="_blank">
                      Chính sách bảo mật
                    </Link>
                  </>
                }
                disabled={isLoading}
              />
              {errors.agreeToTerms && (
                <span className="error-text">{errors.agreeToTerms}</span>
              )}
            </div>

            {errors.submit && (
              <Alert variant="error">{errors.submit}</Alert>
            )}

            <Button
              type="submit"
              variant="primary"
              size="large"
              disabled={isLoading}
              className="register-button"
            >
              {isLoading ? 'Đang đăng ký...' : 'Đăng ký'}
            </Button>
          </form>

          <div className="register-divider">
            <span>hoặc</span>
          </div>

          <div className="register-footer">
            <p className="login-link">
              Đã có tài khoản? <Link to="/auth/login">Đăng nhập ngay</Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Register;

