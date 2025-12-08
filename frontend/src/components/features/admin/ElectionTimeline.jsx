import PropTypes from 'prop-types';
import './ElectionTimeline.css';

const ElectionTimeline = ({ startTime, endTime, registrationDeadline }) => {
  if (!startTime || !endTime) {
    return (
      <div className="election-timeline-empty">
        <p>Chưa thiết lập thời gian cho cuộc bầu cử này.</p>
      </div>
    );
  }

  const now = new Date();
  const start = new Date(startTime);
  const end = new Date(endTime);
  const registration = registrationDeadline ? new Date(registrationDeadline) : null;

  // Helper: Format ngày giờ Việt Nam
  const formatDate = (date) => {
    if (!date) return '';
    return date.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  // Xác định trạng thái
  const getStatus = () => {
    if (now < start) return { label: 'Sắp diễn ra', className: 'status-upcoming' };
    if (now >= start && now <= end) return { label: 'Đang diễn ra', className: 'status-active' };
    return { label: 'Đã kết thúc', className: 'status-ended' };
  };

  const status = getStatus();

  // Tính toán phần trăm tiến độ (cho thanh Progress Bar tổng)
  const totalDuration = end.getTime() - start.getTime();
  const elapsed = now.getTime() - start.getTime();
  const progressPercent = Math.min(Math.max((elapsed / totalDuration) * 100, 0), 100);

  return (
    <div className="election-timeline-card">
      <div className="timeline-header">
        <h3 className="timeline-title">Tiến độ Bầu cử</h3>
        <span className={`timeline-badge ${status.className}`}>
          {status.label}
        </span>
      </div>

      {/* Visual Timeline Bar */}
      <div className="timeline-visual">
        {/* Thanh nền */}
        <div className="timeline-track">
          <div 
            className="timeline-progress" 
            style={{ width: `${progressPercent}%` }} 
          />
        </div>
        
        {/* Các mốc thời gian (Nodes) */}
        <div className="timeline-nodes">
          {registration && (
            <div className={`timeline-node ${now > registration ? 'passed' : ''}`}>
              <div className="node-dot" />
              <div className="node-label">Đóng đăng ký</div>
              <div className="node-date">{formatDate(registration)}</div>
            </div>
          )}
          
          <div className={`timeline-node ${now > start ? 'passed' : ''}`}>
            <div className="node-dot" />
            <div className="node-label">Bắt đầu</div>
            <div className="node-date">{formatDate(start)}</div>
          </div>

          <div className={`timeline-node ${now > end ? 'passed' : ''}`}>
            <div className="node-dot" />
            <div className="node-label">Kết thúc</div>
            <div className="node-date">{formatDate(end)}</div>
          </div>
        </div>
      </div>

      {/* Chi tiết thời gian (Grid Info) */}
      <div className="timeline-details">
        <div className="detail-item">
          <span className="detail-label">Tổng thời gian</span>
          <span className="detail-value">
            {((end - start) / (1000 * 60 * 60)).toFixed(1)} giờ
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Còn lại</span>
          <span className="detail-value">
            {now < end 
              ? `${Math.ceil((end - now) / (1000 * 60 * 60 * 24))} ngày` 
              : '0 ngày'}
          </span>
        </div>
      </div>
    </div>
  );
};

ElectionTimeline.propTypes = {
  startTime: PropTypes.string.isRequired,
  endTime: PropTypes.string.isRequired,
  registrationDeadline: PropTypes.string,
};

export default ElectionTimeline;