import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Card from '../../common/Card';
import Badge from '../../common/Badge';
import Button from '../../common/Button';
import EmptyState from '../../common/EmptyState';
import { QRCodeSVG } from 'qrcode.react';
import './VoteHistory.css';

const VoteHistory = ({ votes, onViewReceipt }) => {
  if (!votes || votes.length === 0) {
    return (
      <EmptyState
        icon="📝"
        title="Chưa có lịch sử bỏ phiếu"
        description="Bạn chưa tham gia bỏ phiếu trong cuộc bầu cử nào."
      />
    );
  }

  return (
    <div className="vote-history">
      <div className="vote-history-header">
        <h2>Lịch sử Bỏ phiếu</h2>
        <Badge variant="primary">{votes.length} phiếu</Badge>
      </div>

      <div className="vote-history-list">
        {votes.map((vote, index) => (
          <Card key={vote.receiptId || index} className="vote-history-item">
            <div className="vote-item-header">
              <div className="vote-item-info">
                <h3>{vote.electionTitle || 'Cuộc bầu cử'}</h3>
                <p className="vote-candidate">
                  Ứng viên: <strong>{vote.candidateName}</strong>
                </p>
                <p className="vote-time">
                  {new Date(vote.timestamp).toLocaleString('vi-VN')}
                </p>
              </div>
              <Badge variant="success">✓ Đã bỏ phiếu</Badge>
            </div>

            <div className="vote-item-details">
              <div className="detail-row">
                <span className="detail-label">Transaction Hash:</span>
                <code className="detail-value">{vote.transactionHash}</code>
              </div>
              <div className="detail-row">
                <span className="detail-label">Receipt ID:</span>
                <span className="detail-value">{vote.receiptId}</span>
              </div>
              {vote.blockNumber && (
                <div className="detail-row">
                  <span className="detail-label">Block Number:</span>
                  <span className="detail-value">{vote.blockNumber}</span>
                </div>
              )}
            </div>

            <div className="vote-item-actions">
              <Button
                variant="outline"
                size="small"
                onClick={() => {
                  window.open(`https://sepolia.etherscan.io/tx/${vote.transactionHash}`, '_blank');
                }}
              >
                🔍 Xem trên Explorer
              </Button>
              <Link to={`/voter/results?election=${vote.electionAddress}`}>
                <Button variant="outline" size="small">
                  📊 Xem kết quả
                </Button>
              </Link>
              {onViewReceipt && (
                <Button
                  variant="outline"
                  size="small"
                  onClick={() => onViewReceipt(vote)}
                >
                  📄 Xem chứng nhận
                </Button>
              )}
            </div>

            <div className="vote-item-qr">
              <QRCodeSVG
                value={`https://sepolia.etherscan.io/tx/${vote.transactionHash}`}
                size={120}
                level="M"
              />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

VoteHistory.propTypes = {
  votes: PropTypes.arrayOf(
    PropTypes.shape({
      receiptId: PropTypes.string.isRequired,
      electionTitle: PropTypes.string.isRequired,
      electionAddress: PropTypes.string.isRequired,
      candidateName: PropTypes.string.isRequired,
      transactionHash: PropTypes.string.isRequired,
      timestamp: PropTypes.string.isRequired,
      blockNumber: PropTypes.number,
      confirmations: PropTypes.number,
    })
  ),
  onViewReceipt: PropTypes.func,
};

export default VoteHistory;

