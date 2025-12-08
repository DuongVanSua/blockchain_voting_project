import { useState } from 'react';
import { useKYCWorkflow } from '../../hooks/useKYCWorkflow';
import { ipfsService } from '../../services/ipfsService';
import { toast } from 'react-hot-toast';
import Card from '../common/Card';
import Button from '../common/Button';
import Textarea from '../common/Textarea';
import FileUpload from '../common/FileUpload';
import Alert from '../common/Alert';
import Badge from '../common/Badge';
import './KycForm.css';

const KycForm = () => {
  const { submitKYC, isSubmitting } = useKYCWorkflow();
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 4;

  const [formData, setFormData] = useState({
    // Step 1: Personal Info
    fullName: '',
    nationalId: '',
    dateOfBirth: '',
    address: '',
    email: '',
    phone: '',
    
    // Step 2: Documents
    idFrontImage: null,
    idBackImage: null,
    idFrontPreview: null,
    idBackPreview: null,
    idFrontHash: null,
    idBackHash: null,
    
    // Step 3: Photo
    photo: null,
    photoPreview: null,
    photoHash: null,
  });

  const [errors, setErrors] = useState({});
  const [uploading, setUploading] = useState(false);

  // Helper: Validation từng bước
  const validateStep = (step) => {
    const newErrors = {};
    
    if (step === 1) {
      if (!formData.fullName.trim()) newErrors.fullName = 'Vui lòng nhập họ tên';
      if (!formData.nationalId.trim()) newErrors.nationalId = 'Vui lòng nhập số CMND/CCCD';
      if (!formData.dateOfBirth) newErrors.dateOfBirth = 'Vui lòng chọn ngày sinh';
      if (!formData.address.trim()) newErrors.address = 'Vui lòng nhập địa chỉ';
      if (!formData.email.trim()) newErrors.email = 'Vui lòng nhập email';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Email không hợp lệ';
      if (!formData.phone.trim()) newErrors.phone = 'Vui lòng nhập SĐT';
      else if (!/^[0-9]{10,11}$/.test(formData.phone.replace(/\s/g, ''))) newErrors.phone = 'SĐT không hợp lệ';
    }
    
    if (step === 2) {
      if (!formData.idFrontImage) newErrors.idFrontImage = 'Thiếu ảnh mặt trước';
      if (!formData.idBackImage) newErrors.idBackImage = 'Thiếu ảnh mặt sau';
    }
    
    if (step === 3) {
      if (!formData.photo) newErrors.photo = 'Thiếu ảnh chân dung';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field) => (e) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: null }));
  };

  const handleFileUpload = async (field, file) => {
    if (!file) return;
    
    if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
      return toast.error('Chỉ chấp nhận file ảnh JPG/PNG');
    }
    
    if (file.size > 5 * 1024 * 1024) {
      return toast.error('Kích thước file tối đa 5MB');
    }
    
    // Preview
    const reader = new window.FileReader();
    reader.onload = (e) => {
      setFormData(prev => ({
        ...prev,
        [field]: file,
        [`${field}Preview`]: e.target.result,
      }));
    };
    reader.readAsDataURL(file);
    
    // Upload IPFS
    setUploading(true);
    try {
      const result = await ipfsService.uploadFile(file);
      if (result.success) {
        setFormData(prev => ({ ...prev, [`${field}Hash`]: result.hash }));
        toast.success('Upload lên IPFS thành công');
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      toast.error(`Lỗi upload: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleNext = () => {
    if (!validateStep(currentStep)) return;
    
    // Check IPFS hashes before proceeding
    if (currentStep === 2 && (!formData.idFrontHash || !formData.idBackHash)) {
      return toast.error('Vui lòng đợi upload ảnh hoàn tất');
    }
    if (currentStep === 3 && !formData.photoHash) {
      return toast.error('Vui lòng đợi upload ảnh hoàn tất');
    }
    
    if (currentStep < totalSteps) setCurrentStep(prev => prev + 1);
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;
    
    try {
      const result = await submitKYC({
        fullName: formData.fullName,
        nationalId: formData.nationalId,
        dateOfBirth: formData.dateOfBirth,
        address: formData.address,
        email: formData.email,
        phone: formData.phone,
        idFrontHash: formData.idFrontHash,
        idBackHash: formData.idBackHash,
        photoHash: formData.photoHash,
      });
      
      if (result.success) {
        toast.success('Gửi hồ sơ KYC thành công!');
        // Redirect logic here
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const progressPercent = ((currentStep - 1) / (totalSteps - 1)) * 100;

  return (
    <div className="kyc-container">
      <div className="kyc-header">
        <h1 className="kyc-title">Xác thực Danh tính (KYC)</h1>
        <p className="kyc-subtitle">Hoàn thành các bước để kích hoạt quyền bỏ phiếu</p>
      </div>

      {/* Steps Indicator */}
      <div className="kyc-progress-wrapper">
        <div className="progress-track-bg">
          <div className="progress-track-fill" style={{ width: `${progressPercent}%` }} />
        </div>
        <div className="steps-indicator">
          {[1, 2, 3, 4].map((step) => (
            <div 
              key={step} 
              className={`step-bubble ${currentStep >= step ? 'active' : ''} ${currentStep > step ? 'completed' : ''}`}
            >
              {currentStep > step ? '✓' : step}
              <span className="step-label-text">
                {['Thông tin', 'Giấy tờ', 'Chân dung', 'Gửi'][step-1]}
              </span>
            </div>
          ))}
        </div>
      </div>

      <Card className="kyc-card">
        {/* Step 1: Info */}
        {currentStep === 1 && (
          <div className="step-content">
            <h2 className="step-title">Thông tin cá nhân</h2>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">
                  Họ và tên <span className="required">*</span>
                </label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={handleInputChange('fullName')}
                  className={`form-input ${errors.fullName ? 'form-input-error' : ''}`}
                />
                {errors.fullName && <span className="form-error">{errors.fullName}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">
                  Số CMND/CCCD <span className="required">*</span>
                </label>
                <input
                  type="text"
                  value={formData.nationalId}
                  onChange={handleInputChange('nationalId')}
                  className={`form-input ${errors.nationalId ? 'form-input-error' : ''}`}
                />
                {errors.nationalId && <span className="form-error">{errors.nationalId}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">
                  Ngày sinh <span className="required">*</span>
                </label>
                <input
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={handleInputChange('dateOfBirth')}
                  className={`form-input ${errors.dateOfBirth ? 'form-input-error' : ''}`}
                />
                {errors.dateOfBirth && <span className="form-error">{errors.dateOfBirth}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">
                  Số điện thoại <span className="required">*</span>
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={handleInputChange('phone')}
                  className={`form-input ${errors.phone ? 'form-input-error' : ''}`}
                />
                {errors.phone && <span className="form-error">{errors.phone}</span>}
              </div>
              <div className="form-group col-span-2">
                <label className="form-label">
                  Email <span className="required">*</span>
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange('email')}
                  className={`form-input ${errors.email ? 'form-input-error' : ''}`}
                />
                {errors.email && <span className="form-error">{errors.email}</span>}
              </div>
              <Textarea
                label="Địa chỉ thường trú"
                value={formData.address}
                onChange={handleInputChange('address')}
                error={errors.address}
                required
                className="col-span-2"
              />
            </div>
          </div>
        )}

        {/* Step 2: Documents */}
        {currentStep === 2 && (
          <div className="step-content">
            <h2 className="step-title">Tải lên giấy tờ tùy thân</h2>
            <Alert variant="info" className="mb-6">
              Ảnh cần rõ nét, không bị lóa sáng và đầy đủ 4 góc.
            </Alert>
            
            <div className="upload-grid">
              <div className="upload-section">
                <label className="upload-label">Mặt trước *</label>
                <FileUpload
                  accept="image/*"
                  onFileChange={(file) => handleFileUpload('idFrontImage', file)}
                  disabled={uploading}
                  error={errors.idFrontImage}
                />
                {formData.idFrontPreview && (
                  <div className="preview-box">
                    <img src={formData.idFrontPreview} alt="Front ID" />
                    {formData.idFrontHash && <Badge variant="success" className="upload-badge">Đã lưu IPFS</Badge>}
                  </div>
                )}
              </div>

              <div className="upload-section">
                <label className="upload-label">Mặt sau *</label>
                <FileUpload
                  accept="image/*"
                  onFileChange={(file) => handleFileUpload('idBackImage', file)}
                  disabled={uploading}
                  error={errors.idBackImage}
                />
                {formData.idBackPreview && (
                  <div className="preview-box">
                    <img src={formData.idBackPreview} alt="Back ID" />
                    {formData.idBackHash && <Badge variant="success" className="upload-badge">Đã lưu IPFS</Badge>}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Selfie */}
        {currentStep === 3 && (
          <div className="step-content">
            <h2 className="step-title">Xác thực khuôn mặt</h2>
            <div className="selfie-container">
              <div className="upload-section mx-auto max-w-md">
                <label className="upload-label">Ảnh chân dung cầm giấy tờ *</label>
                <FileUpload
                  accept="image/*"
                  onFileChange={(file) => handleFileUpload('photo', file)}
                  disabled={uploading}
                  error={errors.photo}
                />
                {formData.photoPreview && (
                  <div className="preview-box selfie-preview">
                    <img src={formData.photoPreview} alt="Selfie" />
                    {formData.photoHash && <Badge variant="success" className="upload-badge">Đã lưu IPFS</Badge>}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Review */}
        {currentStep === 4 && (
          <div className="step-content">
            <h2 className="step-title">Kiểm tra thông tin</h2>
            <Alert variant="warning" className="mb-6">
              Vui lòng kiểm tra kỹ trước khi gửi. Thông tin không thể thay đổi sau khi xác nhận.
            </Alert>

            <div className="review-box">
              <div className="review-group">
                <h3>Thông tin cá nhân</h3>
                <div className="review-row"><span>Họ tên:</span> <strong>{formData.fullName}</strong></div>
                <div className="review-row"><span>CMND/CCCD:</span> <strong>{formData.nationalId}</strong></div>
                <div className="review-row"><span>Email:</span> <strong>{formData.email}</strong></div>
              </div>

              <div className="review-group">
                <h3>Trạng thái tài liệu</h3>
                <div className="review-row">
                  <span>Mặt trước:</span> 
                  <Badge variant={formData.idFrontHash ? 'success' : 'error'}>
                    {formData.idFrontHash ? 'Sẵn sàng' : 'Thiếu'}
                  </Badge>
                </div>
                <div className="review-row">
                  <span>Mặt sau:</span>
                  <Badge variant={formData.idBackHash ? 'success' : 'error'}>
                    {formData.idBackHash ? 'Sẵn sàng' : 'Thiếu'}
                  </Badge>
                </div>
                <div className="review-row">
                  <span>Chân dung:</span>
                  <Badge variant={formData.photoHash ? 'success' : 'error'}>
                    {formData.photoHash ? 'Sẵn sàng' : 'Thiếu'}
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="form-actions">
          {currentStep > 1 && (
            <Button variant="outline" onClick={() => setCurrentStep(p => p - 1)} disabled={isSubmitting}>
              Quay lại
            </Button>
          )}
          
          <div className="spacer" />
          
          {currentStep < totalSteps ? (
            <Button variant="primary" onClick={handleNext} disabled={uploading}>
              Tiếp tục
            </Button>
          ) : (
            <Button variant="primary" onClick={handleSubmit} disabled={isSubmitting || uploading}>
              {isSubmitting ? 'Đang gửi...' : 'Xác nhận gửi hồ sơ'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};

export default KycForm;