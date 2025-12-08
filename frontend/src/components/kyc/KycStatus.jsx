import PropTypes from 'prop-types';
import Card from '../common/Card';
import Button from '../common/Button';
import Alert from '../common/Alert';
import './KycStatus.css';

const KycStatus = ({ status = 'NONE', rejectionReason }) => {
  
  // Helper: Cấu hình trạng thái
  const getStatusConfig = () => {
    switch (status) {
      case 'PENDING':
        return {
          variant: 'warning',
          label: 'Đang chờ xét duyệt',
          icon: '⏳',
          description: 'Hồ sơ của bạn đang được hệ thống và quản trị viên xem xét. Quá trình này thường mất 24-48 giờ.',
          progress: 60,
          step: 2
        };
      case 'APPROVED':
        return {
          variant: 'success',
          label: 'Đã được phê duyệt',
          icon: '✅',
          description: 'Chúc mừng! Danh tính của bạn đã được xác minh. Bạn đã có thể tham gia bỏ phiếu.',
          progress: 100,
          step: 3
        };
      case 'REJECTED':
        return {
          variant: 'error',
          label: 'Đã bị từ chối',
          icon: '❌',
          description: 'Hồ sơ của bạn không đạt yêu cầu. Vui lòng kiểm tra lý do và cập nhật lại thông tin.',
          progress: 100,
          step: 3
        };
      default: // NONE
        return {
          variant: 'neutral',
          label: 'Chưa nộp hồ sơ',
          icon: '📝',
          description: 'Vui lòng hoàn thành KYC để kích hoạt quyền bỏ phiếu.',
          progress: 0,
          step: 0
        };
    }
  };

  const config = getStatusConfig();

  // Helper: Render Timeline Item
  const renderTimelineItem = (stepIndex, title, subtext) => {
    const isCompleted = config.step > stepIndex || (config.step === stepIndex && status === 'APPROVED');
    const isActive = config.step === stepIndex && status === 'PENDING';
    const isRejected = status === 'REJECTED' && stepIndex === 3;

    let statusClass = '';
    if (isCompleted) statusClass = 'completed';
    if (isActive) statusClass = 'active';
    if (isRejected) statusClass = 'rejected';

    return (
      <div className={`timeline-item ${statusClass}`}>
        <div className="timeline-marker">
          <div className="timeline-dot" />
          {stepIndex < 3 && <div className="timeline-line" />}
        </div>
        <div className="timeline-content">
          <h4>{title}</h4>
          <p>{subtext}</p>
        </div>
      </div>
    );
  };

  return (
    <div className="kyc-status-container">
      <div className="kyc-header">
        <h1 className="kyc-title">Trạng thái KYC</h1>
      </div>

      <Card className="kyc-status-card">
        {/* Status Header Icon */}
        <div className="status-hero">
          <div className={`status-icon-wrapper ${config.variant}`}>
            {config.icon}
          </div>
          <h2 className="status-label">{config.label}</h2>
          <p className="status-desc">{config.description}</p>
        </div>

        {/* Progress Timeline */}
        <div className="kyc-timeline-wrapper">
          {renderTimelineItem(1, 'Nộp hồ sơ', 'Thông tin và tài liệu đã được gửi lên hệ thống.')}
          {renderTimelineItem(2, 'Đang xác minh', 'Hệ thống AI và Admin đang kiểm tra tính hợp lệ.')}
          {renderTimelineItem(3, status === 'REJECTED' ? 'Từ chối' : 'Hoàn tất', status === 'REJECTED' ? 'Hồ sơ không đạt yêu cầu.' : 'Quyền bỏ phiếu đã được kích hoạt.')}
        </div>

        {/* Rejection Alert */}
        {status === 'REJECTED' && (
          <Alert variant="error" title="Lý do từ chối" className="rejection-alert">
            {rejectionReason || 'Thông tin không khớp hoặc hình ảnh không rõ nét.'}
          </Alert>
        )}

        {/* Action Buttons */}
        <div className="status-actions">
          {status === 'REJECTED' ? (
            <Button variant="primary" onClick={() => window.location.reload()} className="w-full">
              Cập nhật hồ sơ
            </Button>
          ) : status === 'APPROVED' ? (
            <Button variant="primary" onClick={() => window.location.href = '/voter/dashboard'} className="w-full">
              Bắt đầu bỏ phiếu
            </Button>
          ) : status === 'NONE' ? (
            <Button variant="primary" onClick={() => window.location.reload()} className="w-full">
              Bắt đầu KYC
            </Button>
          ) : (
            <Button variant="outline" onClick={() => window.location.href = '/voter/dashboard'} className="w-full">
              Quay về trang chủ
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};

KycStatus.propTypes = {
  status: PropTypes.oneOf(['NONE', 'PENDING', 'APPROVED', 'REJECTED']),
  rejectionReason: PropTypes.string,
};

export default KycStatus;