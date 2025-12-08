import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import Card from '../../common/Card';
import Badge from '../../common/Badge';
import Button from '../../common/Button';
import './ElectionCard.css';

const ElectionCard = ({ election, hasVoted = false }) => {
  
  // Helper: Xác định trạng thái bầu cử
  const getStatus = () => {
    const now = new Date();
    const startTime = new Date(election.startTime * 1000);
    const endTime = new Date(election.endTime * 1000);

    if (now < startTime) return { type: 'upcoming', label: 'Sắp diễn ra', variant: 'warning' };
    if (now >= startTime && now <= endTime) return { type: 'live', label: 'Đang diễn ra', variant: 'success' };
    return { type: 'closed', label: 'Đã kết thúc', variant: 'default' }; // 'default' cho Badge xám
  };

  const status = getStatus();
  
  // Helper: Tính toán thời gian còn lại
  const formatTimeRemaining = () => {
    const now = new Date();
    const endTime = new Date(election.endTime * 1000);
    const timeRemaining = endTime - now;

    if (timeRemaining <= 0) return 'Đã kết thúc';
    
    const days = Math.floor(timeRemaining / (1000 * 60 * 60 * 24));
    const hours = Math.floor((timeRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) return `${days} ngày ${hours} giờ`;
    if (hours > 0) return `${hours} giờ ${minutes} phút`;
    return `${minutes} phút`;
  };

  // Helper: Format ngày giờ Việt Nam
  const formatDate = (timestamp) => {
    return new Date(timestamp * 1000).toLocaleString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <Card className="election-card" hoverable>
      {/* Header: Title & Badge */}
      <div className="election-card-header">
        <h3 className="election-card-title">
          {election.title || election.name || 'Cuộc bầu cử'}
        </h3>
        <Badge variant={status.variant} size="small">{status.label}</Badge>
      </div>

      {/* Countdown (chỉ hiện khi đang diễn ra) */}
      {status.type === 'live' && (
        <div className="election-card-countdown">
          <svg className="countdown-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <span className="countdown-text">Còn lại: {formatTimeRemaining()}</span>
        </div>
      )}

      {/* Info Grid */}
      <div className="election-card-info">
        <div className="info-row">
          <span className="info-label">Bắt đầu:</span>
          <span className="info-value">{formatDate(election.startTime)}</span>
        </div>
        <div className="info-row">
          <span className="info-label">Kết thúc:</span>
          <span className="info-value">{formatDate(election.endTime)}</span>
        </div>
        
        {/* Số lượng phiếu bầu (nếu có) */}
        {election.totalVotes !== undefined && (
          <div className="info-row highlight">
            <span className="info-label">Đã bỏ phiếu:</span>
            <span className="info-value">{election.totalVotes.toLocaleString()} phiếu</span>
          </div>
        )}
      </div>

      {/* Progress Bar (chỉ hiện khi đang diễn ra) */}
      {status.type === 'live' && (
        <div className="election-card-progress">
          <div className="progress-track">
            <div 
              className="progress-fill" 
              style={{ 
                width: `${Math.min((election.totalVotes || 0) / (election.totalVoters || 1) * 100, 100)}%` 
              }}
            />
          </div>
          <div className="progress-stats">
            <span>Tiến độ bỏ phiếu</span>
            <span>{election.totalVotes || 0} / {election.totalVoters || '--'}</span>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="election-card-actions">
        {status.type === 'live' && !hasVoted && (
          <Link to={`/voter/vote/${election.electionAddress || election.address}`} className="w-full">
            <Button variant="primary" size="medium" className="w-full">
              Bỏ phiếu ngay
            </Button>
          </Link>
        )}
        
        {status.type === 'live' && hasVoted && (
          <Button variant="outline" size="medium" disabled className="w-full">
            Đã bỏ phiếu
          </Button>
        )}
        
        {status.type === 'closed' && (
          <Link to={`/voter/results?election=${election.electionAddress || election.address}`} className="w-full">
            <Button variant="secondary" size="medium" className="w-full">
              Xem kết quả
            </Button>
          </Link>
        )}
        
        {status.type === 'upcoming' && (
          <Button variant="ghost" size="medium" disabled className="w-full">
            Chưa bắt đầu
          </Button>
        )}
      </div>
    </Card>
  );
};

ElectionCard.propTypes = {
  election: PropTypes.shape({
    electionId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    title: PropTypes.string,
    name: PropTypes.string,
    startTime: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
    endTime: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
    totalVotes: PropTypes.number,
    totalVoters: PropTypes.number,
    electionAddress: PropTypes.string,
    address: PropTypes.string,
  }).isRequired,
  hasVoted: PropTypes.bool,
};

export default ElectionCard;