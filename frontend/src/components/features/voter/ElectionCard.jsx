import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
// Date formatting utilities
import Card from '../../common/Card';
import Badge from '../../common/Badge';
import Button from '../../common/Button';
import './ElectionCard.css';

const ElectionCard = ({ election, hasVoted = false }) => {
  const getStatus = () => {
    const now = new Date();
    const startTime = new Date(election.startTime * 1000);
    const endTime = new Date(election.endTime * 1000);

    if (now < startTime) return { type: 'upcoming', label: 'Sắp diễn ra', color: 'warning' };
    if (now >= startTime && now <= endTime) return { type: 'live', label: 'Đang diễn ra', color: 'success' };
    return { type: 'closed', label: 'Đã kết thúc', color: 'neutral' };
  };

  const status = getStatus();
  const now = new Date();
  const endTime = new Date(election.endTime * 1000);
  const timeRemaining = endTime - now;

  const formatTimeRemaining = () => {
    if (timeRemaining <= 0) return 'Đã kết thúc';
    const days = Math.floor(timeRemaining / (1000 * 60 * 60 * 24));
    const hours = Math.floor((timeRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) return `${days} ngày ${hours} giờ`;
    if (hours > 0) return `${hours} giờ ${minutes} phút`;
    return `${minutes} phút`;
  };

  return (
    <Card className="election-card">
      <div className="election-card-header">
        <h3 className="election-card-title">{election.title || election.name || 'Cuộc bầu cử'}</h3>
        <Badge variant={status.color}>{status.label}</Badge>
      </div>

      {status.type === 'live' && (
        <div className="election-card-countdown">
          <span className="countdown-icon"></span>
          <span className="countdown-text">Còn lại: {formatTimeRemaining()}</span>
        </div>
      )}

      <div className="election-card-info">
        <div className="info-item">
          <span className="info-label">Bắt đầu:</span>
          <span className="info-value">
            {new Date(election.startTime * 1000).toLocaleString('vi-VN')}
          </span>
        </div>
        <div className="info-item">
          <span className="info-label">Kết thúc:</span>
          <span className="info-value">
            {new Date(election.endTime * 1000).toLocaleString('vi-VN')}
          </span>
        </div>
        {election.totalVotes !== undefined && (
          <div className="info-item">
            <span className="info-label">Đã bỏ phiếu:</span>
            <span className="info-value">{election.totalVotes || 0} phiếu</span>
          </div>
        )}
      </div>

      {status.type === 'live' && (
        <div className="election-card-progress">
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ 
                width: `${Math.min((election.totalVotes || 0) / (election.totalVoters || 1) * 100, 100)}%` 
              }}
            />
          </div>
          <span className="progress-text">
            {election.totalVotes || 0} / {election.totalVoters || 'N/A'} cử tri
          </span>
        </div>
      )}

      <div className="election-card-actions">
        {status.type === 'live' && !hasVoted && (
          <Link to={`/voter/vote/${election.electionAddress || election.address}`}>
            <Button variant="primary" size="medium" className="vote-button">
              Bỏ phiếu ngay
            </Button>
          </Link>
        )}
        {status.type === 'live' && hasVoted && (
          <Button variant="outline" size="medium" disabled>
            Đã bỏ phiếu
          </Button>
        )}
        {status.type === 'closed' && (
          <Link to={`/voter/results?election=${election.electionAddress || election.address}`}>
            <Button variant="outline" size="medium">
              Xem kết quả
            </Button>
          </Link>
        )}
        {status.type === 'upcoming' && (
          <Button variant="outline" size="medium" disabled>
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
    startTime: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    endTime: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    totalVotes: PropTypes.number,
    totalVoters: PropTypes.number,
    electionAddress: PropTypes.string,
    address: PropTypes.string,
  }).isRequired,
  hasVoted: PropTypes.bool,
};

export default ElectionCard;

