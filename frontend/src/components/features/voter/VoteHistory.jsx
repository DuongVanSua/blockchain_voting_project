import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import Card from '../../common/Card';
import Badge from '../../common/Badge';
import Button from '../../common/Button';
import EmptyState from '../../common/EmptyState';
import './VoteHistory.css';

const VoteHistory = ({ votes, onViewReceipt }) => {
  if (!votes || votes.length === 0) {
    return (
      <EmptyState
        icon="📜"
        title="Chưa có lịch sử bỏ phiếu"
        description="Bạn chưa tham gia bỏ phiếu trong cuộc bầu cử nào."
      />
    );
  }

  return (
    <div className="vote-history">
      <div className="vote-history-header">
        <h2 className="vote-history-title">Lịch sử Bỏ phiếu</h2>
        <Badge variant="primary">{votes.length} phiếu</Badge>
      </div>

      <div className="vote-history-list">
        {votes.map((vote, index) => (
          <Card key={vote.receiptId || index} className="vote-ticket">
            {/* Left Side: Info */}
            <div className="vote-ticket-content">
              <div className="vote-ticket-header">
                <div>
                  <h3 className="vote-election-title">
                    {vote.electionTitle || 'Cuộc bầu cử'}
                  </h3>
                  <p className="vote-timestamp">
                    {new Date(vote.timestamp).toLocaleString('vi-VN')}
                  </p>
                </div>
                <Badge variant="success" className="status-badge">
                  ✓ Đã xác nhận
                </Badge>
              </div>

              <div className="vote-ticket-body">
                <div className="vote-info-row">
                  <span className="info-label">Ứng viên đã chọn</span>
                  <span className="info-value candidate-name">
                    {vote.candidateName}
                  </span>
                </div>
                
                <div className="vote-info-row">
                  <span className="info-label">Mã giao dịch (TxHash)</span>
                  <code className="info-value hash">
                    {vote.transactionHash}
                  </code>
                </div>

                <div className="vote-info-row">
                  <span className="info-label">Mã biên lai</span>
                  <span className="info-value receipt-id">
                    {vote.receiptId}
                  </span>
                </div>
              </div>

              <div className="vote-ticket-actions">
                <Button
                  variant="outline"
                  size="small"
                  onClick={() => window.open(`https://sepolia.etherscan.io/tx/${vote.transactionHash}`, '_blank')}
                >
                  🔍 Etherscan
                </Button>
                
                <Link to={`/voter/results?election=${vote.electionAddress}`}>
                  <Button variant="ghost" size="small">
                    📊 Xem kết quả
                  </Button>
                </Link>

                {onViewReceipt && (
                  <Button
                    variant="ghost"
                    size="small"
                    onClick={() => onViewReceipt(vote)}
                  >
                    📄 Chi tiết
                  </Button>
                )}
              </div>
            </div>

            {/* Right Side: QR Code (Receipt) */}
            <div className="vote-ticket-qr">
              <div className="qr-wrapper">
                <QRCodeSVG
                  value={`https://sepolia.etherscan.io/tx/${vote.transactionHash}`}
                  size={100}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#111827"
                />
              </div>
              <span className="qr-label">Quét để kiểm tra</span>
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
      electionTitle: PropTypes.string,
      electionAddress: PropTypes.string,
      candidateName: PropTypes.string.isRequired,
      transactionHash: PropTypes.string.isRequired,
      timestamp: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      blockNumber: PropTypes.number,
    })
  ),
  onViewReceipt: PropTypes.func,
};

export default VoteHistory;