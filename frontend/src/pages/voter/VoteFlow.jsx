import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useVotingWorkflow } from '../../hooks/useVotingWorkflow';
import { useAppStore } from '../../store/useAppStore';
import CandidateCard from '../../components/features/voter/CandidateCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Skeleton from '../../components/common/Skeleton';
import EmptyState from '../../components/common/EmptyState';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'react-hot-toast';
import { jsPDF } from 'jspdf';
import './VoteFlow.css';

const VoteFlow = () => {
  const { electionAddress } = useParams();
  const navigate = useNavigate();
  const { electionInfo, candidates, hasVoted, castVote, isLoadingElection, isLoadingCandidates, error: votingError } = useVotingWorkflow(electionAddress);
  const { addVoteHistory, user } = useAppStore();
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [viewMode, setViewMode] = useState('grid');
  const [voteReceipt, setVoteReceipt] = useState(null);
  const [confirmed, setConfirmed] = useState(false);

  const handleSelectCandidate = (candidate) => {
    setSelectedCandidate(candidate);
  };

  const handleNext = () => {
    if (currentStep === 1 && selectedCandidate) {
      setCurrentStep(2);
    } else if (currentStep === 2 && confirmed) {
      handleVote();
    }
  };

  const handleVote = async () => {
    if (!selectedCandidate) return;

    setCurrentStep(3);

    try {
      const result = await new Promise((resolve, reject) => {
        castVote(
          {
            candidateId: selectedCandidate.candidateId,
            voteData: { candidateId: selectedCandidate.candidateId },
          },
          {
            onSuccess: (data) => resolve(data),
            onError: (error) => reject(error),
          }
        );
      });


      const receipt = {
        electionTitle: electionInfo?.title || 'Cuộc bầu cử',
        electionAddress: electionAddress,
        candidateName: selectedCandidate.name,
        candidateId: selectedCandidate.candidateId,
        timestamp: new Date().toISOString(),
        transactionHash: result?.transactionHash || 'pending',
        receiptId: `VOTE-${Date.now()}`,
        voterAddress: user?.wallet?.address || 'N/A',
        voterName: user?.name || 'N/A',
      };

      setVoteReceipt(receipt);


      addVoteHistory({
        ...receipt,
        blockNumber: result?.blockNumber || null,
        confirmations: result?.confirmations || 0,
      });

      sendVoteConfirmationEmail(receipt).catch(() => {
        // Ignore email errors
      });

      setCurrentStep(4);
    } catch (error) {
      toast.error(`Lỗi: ${error.message}`);
      setCurrentStep(2);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };


  const sendVoteConfirmationEmail = async (_receipt) => {
    try {
      // Email confirmation service not implemented yet
      // This is a placeholder for future email notification feature
      void _receipt;
    } catch (err) {
      if (import.meta.env.DEV) {
        console.warn('Email confirmation service not available:', err);
      }
    }
  };


  const handleDownloadReceipt = () => {
    if (!voteReceipt) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    let yPos = margin;


    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('CHỨNG NHẬN BỎ PHIẾU', pageWidth / 2, yPos, { align: 'center' });
    yPos += 15;


    doc.setLineWidth(0.5);
    doc.line(margin, yPos, pageWidth - margin, yPos);
    yPos += 10;


    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');

    const content = [
      { label: 'Cuộc bầu cử:', value: voteReceipt.electionTitle },
      { label: 'Ứng viên:', value: voteReceipt.candidateName },
      { label: 'Cử tri:', value: voteReceipt.voterName },
      { label: 'Thời gian:', value: new Date(voteReceipt.timestamp).toLocaleString('vi-VN') },
      { label: 'Transaction Hash:', value: voteReceipt.transactionHash },
      { label: 'Receipt ID:', value: voteReceipt.receiptId },
    ];

    content.forEach((item) => {
      if (yPos > pageHeight - 30) {
        doc.addPage();
        yPos = margin;
      }

      doc.setFont('helvetica', 'bold');
      doc.text(item.label, margin, yPos);
      doc.setFont('helvetica', 'normal');


      const maxWidth = pageWidth - margin * 2 - 60;
      const lines = doc.splitTextToSize(item.value, maxWidth);
      doc.text(lines, margin + 60, yPos);
      yPos += lines.length * 7 + 5;
    });


    yPos += 10;
    if (yPos > pageHeight - 80) {
      doc.addPage();
      yPos = margin;
    }

    doc.setFont('helvetica', 'bold');
    doc.text('Mã QR Xác minh', pageWidth / 2, yPos, { align: 'center' });
    yPos += 10;


    const qrText = `Transaction: ${voteReceipt.transactionHash}\nElection: ${voteReceipt.electionTitle}\nReceipt ID: ${voteReceipt.receiptId}`;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    const qrLines = doc.splitTextToSize(qrText, pageWidth - margin * 2);
    doc.text(qrLines, pageWidth / 2, yPos, { align: 'center' });
    yPos += 15;


    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.text(
      'Lưu ý: Đây là chứng nhận bỏ phiếu trên blockchain. Transaction hash có thể được xác minh trên block explorer.',
      pageWidth / 2,
      pageHeight - 15,
      { align: 'center', maxWidth: pageWidth - margin * 2 }
    );


    doc.save(`vote-receipt-${voteReceipt.receiptId}.pdf`);
    toast.success('Đã tải về chứng nhận PDF!');
  };


  const handleDownloadReceiptText = () => {
    if (!voteReceipt) return;
    const receiptText = `
CHỨNG NHẬN BỎ PHIẾU
==================
Cuộc bầu cử: ${voteReceipt.electionTitle}
Ứng viên: ${voteReceipt.candidateName}
Cử tri: ${voteReceipt.voterName}
Thời gian: ${new Date(voteReceipt.timestamp).toLocaleString('vi-VN')}
Transaction Hash: ${voteReceipt.transactionHash}
Receipt ID: ${voteReceipt.receiptId}
Block Explorer: https://sepolia.etherscan.io/tx/${voteReceipt.transactionHash}
    `.trim();

    const blob = new window.Blob([receiptText], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vote-receipt-${voteReceipt.receiptId}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => window.URL.revokeObjectURL(url), 100);
    toast.success('Đã tải về chứng nhận TXT!');
  };


  if (isLoadingElection || isLoadingCandidates) {
    return (
      <div className="vote-flow">
        <div className="vote-flow-loading">
          <Skeleton width="100%" height="200px" />
          <Skeleton width="100%" height="400px" />
        </div>
      </div>
    );
  }

  if (votingError) {
    return (
      <div className="vote-flow">
        <Card className="error-card">
          <EmptyState
            icon="⚠️"
            title="Lỗi tải dữ liệu"
            description={votingError.message || 'Không thể tải thông tin cuộc bầu cử. Vui lòng thử lại.'}
          >
            <Button
              variant="primary"
              onClick={() => window.location.reload()}
              style={{ marginTop: '16px' }}
            >
              Tải lại trang
            </Button>
          </EmptyState>
        </Card>
      </div>
    );
  }

  if (!electionInfo || !candidates) {
    return (
      <div className="vote-flow">
        <Card className="error-card">
          <EmptyState
            icon="📋"
            title="Không tìm thấy cuộc bầu cử"
            description="Cuộc bầu cử này không tồn tại hoặc đã bị xóa."
          >
            <Button
              variant="primary"
              onClick={() => navigate('/voter/dashboard')}
              style={{ marginTop: '16px' }}
            >
              Về trang chủ
            </Button>
          </EmptyState>
        </Card>
      </div>
    );
  }


  if (hasVoted) {
    return (
      <div className="vote-flow">
        <Card className="already-voted-card">
          <div className="already-voted-icon"></div>
          <h1>Bạn đã bỏ phiếu</h1>
          <p>Cảm ơn bạn đã tham gia bầu cử!</p>
          <p className="already-voted-note">
            Phiếu bầu của bạn đã được ghi nhận trên blockchain và không thể thay đổi.
          </p>
          <div className="already-voted-actions">
            <Button variant="outline" onClick={() => navigate('/voter/dashboard')}>
              Về trang chủ
            </Button>
            <Button variant="primary" onClick={() => navigate(`/voter/results?election=${electionAddress}`)}>
              Xem kết quả
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="vote-flow">
      <div className="vote-flow-header">
        <div className="vote-flow-breadcrumb">
          <button onClick={() => navigate('/voter/dashboard')} className="breadcrumb-link">
            ← Trang chủ
          </button>
          <span>/</span>
          <span>Bỏ phiếu</span>
        </div>
        <h1>{electionInfo.title || 'Cuộc bầu cử'}</h1>
        <div className="vote-flow-countdown">
          <Badge variant="warning">Đang diễn ra</Badge>
        </div>
      </div>

      <div className="vote-flow-progress">
        <div className={`progress-step ${currentStep >= 1 ? 'active' : ''} ${currentStep > 1 ? 'completed' : ''}`}>
          <div className="step-number">1</div>
          <div className="step-label">Chọn ứng viên</div>
        </div>
        <div className="progress-line" />
        <div className={`progress-step ${currentStep >= 2 ? 'active' : ''} ${currentStep > 2 ? 'completed' : ''}`}>
          <div className="step-number">2</div>
          <div className="step-label">Xác nhận</div>
        </div>
        <div className="progress-line" />
        <div className={`progress-step ${currentStep >= 3 ? 'active' : ''} ${currentStep > 3 ? 'completed' : ''}`}>
          <div className="step-number">3</div>
          <div className="step-label">Xử lý</div>
        </div>
        <div className="progress-line" />
        <div className={`progress-step ${currentStep >= 4 ? 'active' : ''}`}>
          <div className="step-number">4</div>
          <div className="step-label">Hoàn tất</div>
        </div>
      </div>

      {currentStep === 1 && (
        <Card className="vote-step-card">
          <div className="step-header">
            <h2>Chọn ứng viên</h2>
            <div className="view-toggle">
              <button
                className={`toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
              >
                Grid
              </button>
              <button
                className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
                onClick={() => setViewMode('list')}
              >
                List
              </button>
            </div>
          </div>

          {candidates.length === 0 ? (
            <EmptyState
              icon=""
              title="Chưa có ứng viên"
              description="Cuộc bầu cử này chưa có ứng viên nào được đăng ký."
            />
          ) : (
            <>
              <div className={`candidates-container candidates-${viewMode}`}>
                {candidates.map((candidate) => (
                  <CandidateCard
                    key={candidate.candidateId}
                    candidate={candidate}
                    isSelected={selectedCandidate?.candidateId === candidate.candidateId}
                    onSelect={handleSelectCandidate}
                    viewMode={viewMode}
                  />
                ))}
              </div>

              {selectedCandidate && (
                <div className="floating-action">
                  <Button
                    variant="primary"
                    size="large"
                    onClick={handleNext}
                    className="continue-button"
                  >
                    Tiếp tục với {selectedCandidate.name} →
                  </Button>
                </div>
              )}
            </>
          )}
        </Card>
      )}

      {currentStep === 2 && (
        <Card className="vote-step-card">
          <div className="step-header">
            <h2>Xác nhận bỏ phiếu</h2>
          </div>

          <div className="confirmation-summary">
            <div className="selected-candidate-display">
              {selectedCandidate?.image ? (
                <img src={selectedCandidate.image} alt={selectedCandidate.name} />
              ) : (
                <div className="candidate-avatar-large">
                  {selectedCandidate?.name?.charAt(0) || '?'}
                </div>
              )}
              <h3>{selectedCandidate?.name}</h3>
              <p className="candidate-party">{selectedCandidate?.party || 'Độc lập'}</p>
            </div>

            <div className="warning-box">
              <div className="warning-icon"></div>
              <div className="warning-text">
                <strong>Lưu ý quan trọng:</strong>
                <p>Lựa chọn của bạn không thể thay đổi sau khi xác nhận. Vui lòng kiểm tra kỹ trước khi bỏ phiếu.</p>
              </div>
            </div>

            <div className="confirmation-checkbox">
              <input
                type="checkbox"
                id="confirm-vote"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              <label htmlFor="confirm-vote">
                Tôi xác nhận đã kiểm tra kỹ lựa chọn và muốn bỏ phiếu cho ứng viên này
              </label>
            </div>

            <div className="confirmation-actions">
              <Button variant="outline" onClick={handleBack}>
                ← Quay lại
              </Button>
              <Button
                variant="primary"
                size="large"
                onClick={handleNext}
                disabled={!confirmed}
                className="confirm-vote-button"
              >
                Xác nhận và Bỏ phiếu
              </Button>
            </div>
          </div>
        </Card>
      )}

      {currentStep === 3 && (
        <Card className="vote-step-card processing-card">
          <div className="processing-content">
            <div className="processing-spinner" />
            <h2>Đang xử lý phiếu bầu...</h2>
            <div className="processing-steps">
              <div className="processing-step completed">
                <span className="step-icon"></span>
                <span>Mã hóa phiếu bầu</span>
              </div>
              <div className="processing-step completed">
                <span className="step-icon"></span>
                <span>Ký giao dịch</span>
              </div>
              <div className="processing-step active">
                <span className="step-icon spinner-small" />
                <span>Gửi lên blockchain...</span>
              </div>
              <div className="processing-step">
                <span className="step-icon">○</span>
                <span>Chờ xác nhận</span>
              </div>
            </div>
          </div>
        </Card>
      )}

      {currentStep === 4 && voteReceipt && (
        <Card className="vote-step-card success-card">
          <div className="success-content">
            <div className="success-icon">🎉</div>
            <h2>Bỏ phiếu thành công!</h2>
            <p className="success-message">
              Phiếu bầu của bạn đã được ghi nhận trên blockchain.
            </p>

            <div className="receipt-section">
              <h3>Thông tin giao dịch</h3>
              <div className="receipt-info">
                <div className="receipt-item">
                  <span className="receipt-label">Transaction Hash:</span>
                  <span className="receipt-value receipt-hash">
                    {voteReceipt.transactionHash}
                    <button
                      className="copy-button"
                      onClick={() => {
                        window.navigator.clipboard.writeText(voteReceipt.transactionHash);
                        toast.success('Đã sao chép!');
                      }}
                    >
                      📋
                    </button>
                  </span>
                </div>
                <div className="receipt-item">
                  <span className="receipt-label">Thời gian:</span>
                  <span className="receipt-value">
                    {new Date(voteReceipt.timestamp).toLocaleString('vi-VN')}
                  </span>
                </div>
                <div className="receipt-item">
                  <span className="receipt-label">Receipt ID:</span>
                  <span className="receipt-value">{voteReceipt.receiptId}</span>
                </div>
              </div>

              <div className="receipt-qr">
                <div className="qr-container">
                  <QRCodeSVG
                    value={`https://sepolia.etherscan.io/tx/${voteReceipt.transactionHash}`}
                    size={200}
                    level="H"
                    includeMargin={true}
                  />
                  <p className="qr-label">Quét mã QR để xem trên block explorer</p>
                  <p className="qr-hash-small">{voteReceipt.transactionHash.slice(0, 20)}...{voteReceipt.transactionHash.slice(-10)}</p>
                </div>
              </div>
            </div>

            <div className="success-actions">
              <div className="download-buttons">
                <Button variant="primary" onClick={handleDownloadReceipt}>
                  Tải về PDF
                </Button>
                <Button variant="outline" onClick={handleDownloadReceiptText}>
                  Tải về TXT
                </Button>
              </div>
              <Button variant="primary" onClick={() => navigate('/voter/dashboard')}>
                Về trang chủ
              </Button>
              <Button variant="outline" onClick={() => navigate(`/voter/results?election=${electionAddress}`)}>
                Xem kết quả
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};

export default VoteFlow;
