import { useState } from 'react';
import { useKYCWorkflow } from '../../hooks/useKYCWorkflow';
import { ipfsService } from '../../services/ipfsService';
import Card from '../common/Card';
import Button from '../common/Button';
import Input from '../common/Input';
import Textarea from '../common/Textarea';
import FileUpload from '../common/FileUpload';
import ProgressBar from '../common/ProgressBar';
import Alert from '../common/Alert';
import Badge from '../common/Badge';
import { toast } from 'react-hot-toast';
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
    
    // Step 2: ID Documents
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
    
    // Step 4: Review
    // All data from previous steps
  });

  const [errors, setErrors] = useState({});
  const [uploading, setUploading] = useState(false);

  // Validation
  const validateStep = (step) => {
    const newErrors = {};
    
    if (step === 1) {
      if (!formData.fullName.trim()) newErrors.fullName = 'Vui lòng nhập họ tên';
      if (!formData.nationalId.trim()) newErrors.nationalId = 'Vui lòng nhập số CMND/CCCD';
      if (!formData.dateOfBirth) newErrors.dateOfBirth = 'Vui lòng chọn ngày sinh';
      if (!formData.address.trim()) newErrors.address = 'Vui lòng nhập địa chỉ';
      if (!formData.email.trim()) newErrors.email = 'Vui lòng nhập email';
      if (!formData.phone.trim()) newErrors.phone = 'Vui lòng nhập số điện thoại';
      
      // Email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (formData.email && !emailRegex.test(formData.email)) {
        newErrors.email = 'Email không hợp lệ';
      }
      
      // Phone validation
      const phoneRegex = /^[0-9]{10,11}$/;
      if (formData.phone && !phoneRegex.test(formData.phone.replace(/\s/g, ''))) {
        newErrors.phone = 'Số điện thoại không hợp lệ';
      }
    }
    
    if (step === 2) {
      if (!formData.idFrontImage) newErrors.idFrontImage = 'Vui lòng upload ảnh mặt trước CMND/CCCD';
      if (!formData.idBackImage) newErrors.idBackImage = 'Vui lòng upload ảnh mặt sau CMND/CCCD';
    }
    
    if (step === 3) {
      if (!formData.photo) newErrors.photo = 'Vui lòng upload ảnh chân dung';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field) => (e) => {
    setFormData({ ...formData, [field]: e.target.value });
    // Clear error when user types
    if (errors[field]) {
      setErrors({ ...errors, [field]: null });
    }
  };

  const handleFileUpload = async (field, file) => {
    if (!file) return;
    
    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!validTypes.includes(file.type)) {
      toast.error('Chỉ chấp nhận file ảnh JPG/PNG');
      return;
    }
    
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Kích thước file không được vượt quá 5MB');
      return;
    }
    
    // Create preview
    const reader = new window.FileReader();
    reader.onload = (e) => {
      setFormData({
        ...formData,
        [field]: file,
        [`${field}Preview`]: e.target.result,
      });
    };
    reader.readAsDataURL(file);
    
    // Upload to IPFS
    setUploading(true);
    try {
      const result = await ipfsService.uploadFile(file);
      if (result.success) {
        setFormData({
          ...formData,
          [field]: file,
          [`${field}Preview`]: reader.result,
          [`${field}Hash`]: result.hash,
        });
        toast.success('Upload thành công!');
      } else {
        toast.error('Upload thất bại: ' + result.error);
      }
    } catch (error) {
      toast.error('Lỗi upload: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleNext = async () => {
    if (!validateStep(currentStep)) {
      return;
    }
    
    // Upload files before moving to next step
    if (currentStep === 2) {
      if (!formData.idFrontHash || !formData.idBackHash) {
        toast.error('Vui lòng đợi upload hoàn tất');
        return;
      }
    }
    
    if (currentStep === 3) {
      if (!formData.photoHash) {
        toast.error('Vui lòng đợi upload hoàn tất');
        return;
      }
    }
    
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) {
      return;
    }
    
    const kycData = {
      fullName: formData.fullName,
      nationalId: formData.nationalId,
      dateOfBirth: formData.dateOfBirth,
      address: formData.address,
      email: formData.email,
      phone: formData.phone,
      idFrontHash: formData.idFrontHash,
      idBackHash: formData.idBackHash,
      photoHash: formData.photoHash,
    };
    
    try {
      const result = await submitKYC(kycData);
      if (result.success) {
        toast.success('Gửi KYC thành công! Vui lòng chờ phê duyệt.');
        // Reset form or redirect
      } else {
        toast.error('Gửi KYC thất bại: ' + result.error);
      }
    } catch (error) {
      toast.error('Lỗi: ' + error.message);
    }
  };

  const progress = (currentStep / totalSteps) * 100;

  return (
    <div className="kyc-form">
      <div className="kyc-form-header">
        <h1>Đăng ký KYC</h1>
        <p className="kyc-form-subtitle">Vui lòng điền đầy đủ thông tin để được xác thực</p>
      </div>

      {/* Progress Bar */}
      <div className="kyc-progress">
        <ProgressBar value={progress} />
        <div className="kyc-steps">
          <div className={`kyc-step ${currentStep >= 1 ? 'active' : ''} ${currentStep > 1 ? 'completed' : ''}`}>
            <div className="step-number">1</div>
            <div className="step-label">Thông tin cá nhân</div>
          </div>
          <div className={`kyc-step ${currentStep >= 2 ? 'active' : ''} ${currentStep > 2 ? 'completed' : ''}`}>
            <div className="step-number">2</div>
            <div className="step-label">CMND/CCCD</div>
          </div>
          <div className={`kyc-step ${currentStep >= 3 ? 'active' : ''} ${currentStep > 3 ? 'completed' : ''}`}>
            <div className="step-number">3</div>
            <div className="step-label">Ảnh chân dung</div>
          </div>
          <div className={`kyc-step ${currentStep >= 4 ? 'active' : ''}`}>
            <div className="step-number">4</div>
            <div className="step-label">Xem lại & Gửi</div>
          </div>
        </div>
      </div>

      <Card className="kyc-form-card">
        {/* Step 1: Personal Info */}
        {currentStep === 1 && (
          <div className="kyc-step-content">
            <h2>Thông tin cá nhân</h2>
            <div className="form-grid">
              <Input
                label="Họ tên đầy đủ *"
                value={formData.fullName}
                onChange={handleInputChange('fullName')}
                error={errors.fullName}
                required
              />
              <Input
                label="Số CMND/CCCD *"
                value={formData.nationalId}
                onChange={handleInputChange('nationalId')}
                error={errors.nationalId}
                required
              />
              <Input
                label="Ngày sinh *"
                type="date"
                value={formData.dateOfBirth}
                onChange={handleInputChange('dateOfBirth')}
                error={errors.dateOfBirth}
                required
              />
              <Input
                label="Email *"
                type="email"
                value={formData.email}
                onChange={handleInputChange('email')}
                error={errors.email}
                required
              />
              <Input
                label="Số điện thoại *"
                type="tel"
                value={formData.phone}
                onChange={handleInputChange('phone')}
                error={errors.phone}
                required
              />
              <Textarea
                label="Địa chỉ thường trú *"
                value={formData.address}
                onChange={handleInputChange('address')}
                error={errors.address}
                rows={3}
                required
              />
            </div>
          </div>
        )}

        {/* Step 2: ID Documents */}
        {currentStep === 2 && (
          <div className="kyc-step-content">
            <h2>Ảnh CMND/CCCD</h2>
            <Alert variant="info">
              Vui lòng upload ảnh rõ ràng, đầy đủ thông tin. Ảnh phải là file JPG/PNG, tối đa 5MB.
            </Alert>
            
            <div className="upload-grid">
              <div className="upload-item">
                <label>Ảnh mặt trước CMND/CCCD *</label>
                <FileUpload
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={(file) => handleFileUpload('idFrontImage', file)}
                  disabled={uploading}
                />
                {formData.idFrontPreview && (
                  <div className="preview-container">
                    <img src={formData.idFrontPreview} alt="ID Front" />
                    {formData.idFrontHash && (
                      <Badge variant="success">Đã upload</Badge>
                    )}
                  </div>
                )}
                {errors.idFrontImage && (
                  <span className="error-text">{errors.idFrontImage}</span>
                )}
              </div>
              
              <div className="upload-item">
                <label>Ảnh mặt sau CMND/CCCD *</label>
                <FileUpload
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={(file) => handleFileUpload('idBackImage', file)}
                  disabled={uploading}
                />
                {formData.idBackPreview && (
                  <div className="preview-container">
                    <img src={formData.idBackPreview} alt="ID Back" />
                    {formData.idBackHash && (
                      <Badge variant="success">Đã upload</Badge>
                    )}
                  </div>
                )}
                {errors.idBackImage && (
                  <span className="error-text">{errors.idBackImage}</span>
                )}
              </div>
            </div>
            
            {uploading && (
              <Alert variant="info">Đang upload lên IPFS...</Alert>
            )}
          </div>
        )}

        {/* Step 3: Photo */}
        {currentStep === 3 && (
          <div className="kyc-step-content">
            <h2>Ảnh chân dung</h2>
            <Alert variant="info">
              Vui lòng upload ảnh chân dung rõ ràng, chụp thẳng mặt. Ảnh phải là file JPG/PNG, tối đa 5MB.
            </Alert>
            
            <div className="upload-item">
              <FileUpload
                accept="image/jpeg,image/jpg,image/png"
                onChange={(file) => handleFileUpload('photo', file)}
                disabled={uploading}
              />
              {formData.photoPreview && (
                <div className="preview-container photo-preview">
                  <img src={formData.photoPreview} alt="Photo" />
                  {formData.photoHash && (
                    <Badge variant="success">✓ Đã upload</Badge>
                  )}
                </div>
              )}
              {errors.photo && (
                <span className="error-text">{errors.photo}</span>
              )}
            </div>
            
            {uploading && (
              <Alert variant="info">Đang upload lên IPFS...</Alert>
            )}
          </div>
        )}

        {/* Step 4: Review */}
        {currentStep === 4 && (
          <div className="kyc-step-content">
            <h2>Xem lại thông tin</h2>
            <Alert variant="warning">
              <strong>Lưu ý:</strong> Vui lòng kiểm tra kỹ thông tin trước khi gửi. Sau khi gửi, bạn sẽ không thể chỉnh sửa.
            </Alert>
            
            <div className="review-section">
              <h3>Thông tin cá nhân</h3>
              <div className="review-grid">
                <div className="review-item">
                  <span className="review-label">Họ tên:</span>
                  <span className="review-value">{formData.fullName}</span>
                </div>
                <div className="review-item">
                  <span className="review-label">Số CMND/CCCD:</span>
                  <span className="review-value">{formData.nationalId}</span>
                </div>
                <div className="review-item">
                  <span className="review-label">Ngày sinh:</span>
                  <span className="review-value">{new Date(formData.dateOfBirth).toLocaleDateString('vi-VN')}</span>
                </div>
                <div className="review-item">
                  <span className="review-label">Email:</span>
                  <span className="review-value">{formData.email}</span>
                </div>
                <div className="review-item">
                  <span className="review-label">Số điện thoại:</span>
                  <span className="review-value">{formData.phone}</span>
                </div>
                <div className="review-item">
                  <span className="review-label">Địa chỉ:</span>
                  <span className="review-value">{formData.address}</span>
                </div>
              </div>
              
              <h3>Tài liệu đã upload</h3>
              <div className="review-documents">
                <div className="review-doc-item">
                  <span>CMND/CCCD mặt trước:</span>
                  {formData.idFrontHash ? (
                    <Badge variant="success">✓ Đã upload</Badge>
                  ) : (
                    <Badge variant="error">Chưa upload</Badge>
                  )}
                </div>
                <div className="review-doc-item">
                  <span>CMND/CCCD mặt sau:</span>
                  {formData.idBackHash ? (
                    <Badge variant="success">✓ Đã upload</Badge>
                  ) : (
                    <Badge variant="error">Chưa upload</Badge>
                  )}
                </div>
                <div className="review-doc-item">
                  <span>Ảnh chân dung:</span>
                  {formData.photoHash ? (
                    <Badge variant="success">✓ Đã upload</Badge>
                  ) : (
                    <Badge variant="error">Chưa upload</Badge>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="kyc-form-actions">
          {currentStep > 1 && (
            <Button variant="outline" onClick={handleBack} disabled={isSubmitting || uploading}>
              ← Quay lại
            </Button>
          )}
          {currentStep < totalSteps ? (
            <Button
              variant="primary"
              onClick={handleNext}
              disabled={isSubmitting || uploading}
            >
              Tiếp tục →
            </Button>
          ) : (
            <Button
              variant="primary"
              onClick={handleSubmit}
              disabled={isSubmitting || uploading}
              size="large"
            >
              {isSubmitting ? 'Đang gửi...' : 'Gửi đăng ký KYC'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};

export default KycForm;

