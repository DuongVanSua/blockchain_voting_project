import PropTypes from 'prop-types';
import Card from '../common/Card';
import Badge from '../common/Badge';
import Button from '../common/Button';
import Alert from '../common/Alert';
import ProgressBar from '../common/ProgressBar';
import './KycStatus.css';

const KycStatus = ({ status, rejectionReason }) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'PENDING':
        return {
          variant: 'warning',
          label: 'Đang chờ xét duyệt',
          icon: '',
          description: 'Hồ sơ của bạn đang được xem xét. Vui lòng chờ phản hồi từ hệ thống.',
          progress: 50,
        };
      case 'APPROVED':
        return {
          variant: 'success',
          label: 'Đã được phê duyệt',
          icon: '',
          description: 'Chúc mừng! Hồ sơ KYC của bạn đã được phê duyệt. Bạn có thể tham gia bầu cử.',
          progress: 100,
        };
      case 'REJECTED':
        return {
          variant: 'error',
          label: 'Đã bị từ chối',
          icon: '',
          description: 'Hồ sơ của bạn đã bị từ chối. Vui lòng xem lý do và nộp lại.',
          progress: 0,
        };
      default:
        return {
          variant: 'default',
          label: 'Chưa nộp hồ sơ',
          icon: '',
          description: 'Bạn chưa nộp hồ sơ KYC.',
          progress: 0,
        };
    }
  };

  const config = getStatusConfig();

  return (
    <div className="kyc-status">
      <div className="kyc-status-header">
        <h1>Trạng thái KYC</h1>
      </div>

      <Card className="kyc-status-card">
        <div className="status-display">
          <div className="status-icon">{config.icon}</div>
          <h2>{config.label}</h2>
          <Badge variant={config.variant} size="large">
            {config.label}
          </Badge>
        </div>

        <div className="status-description">
          <p>{config.description}</p>
        </div>

        {/* Progress Timeline */}
        <div className="kyc-timeline">
          <div className="timeline-item completed">
            <div className="timeline-dot" />
            <div className="timeline-content">
              <h4>Đã nộp hồ sơ</h4>
              <p>Thông tin và tài liệu đã được gửi</p>
            </div>
          </div>

          <div className={`timeline-item ${status !== 'NONE' ? 'completed' : ''} ${status === 'PENDING' ? 'active' : ''}`}>
            <div className="timeline-dot" />
            <div className="timeline-content">
              <h4>Đang xác minh</h4>
              <p>Hệ thống đang kiểm tra thông tin</p>
            </div>
          </div>

          <div className={`timeline-item ${status === 'APPROVED' ? 'completed' : ''} ${status === 'PENDING' ? 'active' : ''}`}>
            <div className="timeline-dot" />
            <div className="timeline-content">
              <h4>Chờ phê duyệt</h4>
              <p>Đang chờ quản trị viên phê duyệt</p>
            </div>
          </div>

          <div className={`timeline-item ${status === 'APPROVED' ? 'completed' : ''}`}>
            <div className="timeline-dot" />
            <div className="timeline-content">
              <h4>Hoàn tất</h4>
              <p>KYC đã được phê duyệt</p>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="status-progress">
          <ProgressBar value={config.progress} />
          <span className="progress-text">{config.progress}% hoàn thành</span>
        </div>

        {/* Rejection Reason */}
        {status === 'REJECTED' && rejectionReason && (
          <Alert variant="error" className="rejection-alert">
            <strong>Lý do từ chối:</strong>
            <p>{rejectionReason}</p>
          </Alert>
        )}

        {/* Actions */}
        <div className="status-actions">
          {status === 'REJECTED' && (
            <Button variant="primary" onClick={() => window.location.reload()}>
              Nộp lại hồ sơ
            </Button>
          )}
          {status === 'APPROVED' && (
            <Button variant="primary" onClick={() => window.location.href = '/voter/dashboard'}>
              Về trang chủ
            </Button>
          )}
          <Button variant="outline" onClick={() => window.location.href = '/voter/dashboard'}>
            Về trang chủ
          </Button>
        </div>
      </Card>
    </div>
  );
};

KycStatus.propTypes = {
  status: PropTypes.string.isRequired,
  rejectionReason: PropTypes.string,
};

export default KycStatus;

