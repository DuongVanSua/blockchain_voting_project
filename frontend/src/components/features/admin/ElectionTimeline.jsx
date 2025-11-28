import PropTypes from 'prop-types';
import './ElectionTimeline.css';

const ElectionTimeline = ({ startTime, endTime, registrationDeadline }) => {
  if (!startTime || !endTime) {
    return (
      <div className="election-timeline-empty">
        <p>Vui lòng chọn thời gian bắt đầu và kết thúc</p>
      </div>
    );
  }

  const now = new Date();
  const start = new Date(startTime);
  const end = new Date(endTime);
  const registration = registrationDeadline ? new Date(registrationDeadline) : null;

  const totalDuration = end.getTime() - start.getTime();
  const registrationDuration = registration ? (start.getTime() - registration.getTime()) : 0;
  const votingDuration = totalDuration;
  const registrationPercent = registration ? (registrationDuration / (totalDuration + registrationDuration)) * 100 : 0;
  const votingPercent = 100 - registrationPercent;

  const formatDate = (date) => {
    return date.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatus = () => {
    if (now < start) return 'upcoming';
    if (now >= start && now <= end) return 'active';
    return 'ended';
  };

  const status = getStatus();

  return (
    <div className="election-timeline">
      <div className="timeline-header">
        <h3>Timeline Cuộc Bầu cử</h3>
        <span className={`timeline-status ${status}`}>
          {status === 'upcoming' && '⏳ Sắp diễn ra'}
          {status === 'active' && '🟢 Đang diễn ra'}
          {status === 'ended' && '🔴 Đã kết thúc'}
        </span>
      </div>

      <div className="timeline-container">
        {registration && (
          <div className="timeline-phase registration-phase" style={{ width: `${registrationPercent}%` }}>
            <div className="phase-label">Đăng ký ứng viên</div>
            <div className="phase-date">{formatDate(registration)}</div>
            <div className="phase-bar" />
          </div>
        )}

        <div className="timeline-phase voting-phase" style={{ width: `${votingPercent}%` }}>
          <div className="phase-label">Bỏ phiếu</div>
          <div className="phase-dates">
            <div className="phase-date">{formatDate(start)}</div>
            <div className="phase-separator">→</div>
            <div className="phase-date">{formatDate(end)}</div>
          </div>
          <div className="phase-bar" />
        </div>
      </div>

      <div className="timeline-details">
        <div className="timeline-detail-item">
          <span className="detail-label">Bắt đầu:</span>
          <span className="detail-value">{formatDate(start)}</span>
        </div>
        <div className="timeline-detail-item">
          <span className="detail-label">Kết thúc:</span>
          <span className="detail-value">{formatDate(end)}</span>
        </div>
        <div className="timeline-detail-item">
          <span className="detail-label">Thời lượng:</span>
          <span className="detail-value">
            {Math.floor(totalDuration / (1000 * 60 * 60 * 24))} ngày
          </span>
        </div>
      </div>
    </div>
  );
};

ElectionTimeline.propTypes = {
  startTime: PropTypes.string,
  endTime: PropTypes.string,
  registrationDeadline: PropTypes.string,
};

export default ElectionTimeline;

