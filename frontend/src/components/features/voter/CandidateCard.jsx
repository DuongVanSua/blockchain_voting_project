import { useState } from 'react';
import PropTypes from 'prop-types';
import Card from '../../common/Card';
import Button from '../../common/Button';
import Modal from '../../common/Modal';
import './CandidateCard.css';

const CandidateCard = ({ 
  candidate, 
  isSelected = false, 
  onSelect, 
  viewMode = 'grid' 
}) => {
  const [showDetails, setShowDetails] = useState(false);

  // Helper: Xử lý click chọn
  const handleSelect = (e) => {
    e.stopPropagation();
    if (onSelect) onSelect(candidate);
  };

  // Helper: Mở modal chi tiết
  const handleShowDetails = (e) => {
    e.stopPropagation();
    setShowDetails(true);
  };

  // Render: List View (Dạng danh sách ngang)
  if (viewMode === 'list') {
    return (
      <div 
        className={`candidate-card-list ${isSelected ? 'selected' : ''}`}
        onClick={handleSelect}
        role="button"
        tabIndex="0"
      >
        <div className="candidate-avatar-list">
          {candidate.image ? (
            <img src={candidate.image} alt={candidate.name} />
          ) : (
            <div className="avatar-placeholder">
              {candidate.name?.charAt(0) || '?'}
            </div>
          )}
        </div>
        
        <div className="candidate-info-list">
          <h4 className="candidate-name">{candidate.name}</h4>
          <p className="candidate-party">{candidate.party || 'Độc lập'}</p>
        </div>

        <div className="candidate-actions-list">
          <Button 
            variant="outline" 
            size="small"
            onClick={handleShowDetails}
          >
            Chi tiết
          </Button>
          
          <div className="radio-select">
            <div className={`custom-radio ${isSelected ? 'checked' : ''}`} />
          </div>
        </div>

        {/* Modal chi tiết (dùng chung logic render) */}
        <CandidateDetailModal 
          isOpen={showDetails} 
          onClose={() => setShowDetails(false)} 
          candidate={candidate} 
          onConfirm={handleSelect}
        />
      </div>
    );
  }

  // Render: Grid View (Dạng thẻ đứng - Mặc định)
  return (
    <>
      <Card 
        className={`candidate-card ${isSelected ? 'selected' : ''}`}
        onClick={handleSelect}
        hoverable
      >
        <div className="candidate-avatar">
          {candidate.image ? (
            <img src={candidate.image} alt={candidate.name} />
          ) : (
            <div className="avatar-placeholder">
              {candidate.name?.charAt(0) || '?'}
            </div>
          )}
          
          {isSelected && (
            <div className="selected-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
          )}
        </div>

        <div className="candidate-info">
          <h4 className="candidate-name">{candidate.name}</h4>
          <p className="candidate-party">{candidate.party || 'Độc lập'}</p>
          {candidate.age && <span className="candidate-age">{candidate.age} tuổi</span>}
        </div>

        <div className="candidate-actions">
          <Button 
            variant="outline" 
            size="small"
            onClick={handleShowDetails}
            className="w-full"
          >
            Xem tiểu sử
          </Button>
        </div>
      </Card>

      <CandidateDetailModal 
        isOpen={showDetails} 
        onClose={() => setShowDetails(false)} 
        candidate={candidate} 
        onConfirm={() => {
          handleSelect({ stopPropagation: () => {} }); // Mock event
          setShowDetails(false);
        }}
      />
    </>
  );
};

// Sub-component: Modal chi tiết ứng viên
const CandidateDetailModal = ({ isOpen, onClose, candidate, onConfirm }) => {
  if (!isOpen) return null;
  
  return (
  <Modal
    isOpen={isOpen}
    onClose={onClose}
    title="Thông tin ứng viên"
    size="medium"
  >
    <div className="candidate-details">
      <div className="details-header">
        <div className="details-avatar">
          {candidate.image ? (
            <img src={candidate.image} alt={candidate.name} />
          ) : (
            <div className="avatar-placeholder-large">
              {candidate.name?.charAt(0) || '?'}
            </div>
          )}
        </div>
        <div className="details-header-info">
          <h3>{candidate.name}</h3>
          <p className="party-badge">{candidate.party || 'Độc lập'}</p>
          {candidate.age && <p className="text-secondary">Tuổi: {candidate.age}</p>}
        </div>
      </div>

      <div className="details-content">
        {candidate.bio && (
          <div className="details-section">
            <h4>Tiểu sử</h4>
            <p>{candidate.bio}</p>
          </div>
        )}
        
        {candidate.policies && candidate.policies.length > 0 && (
          <div className="details-section">
            <h4>Chính sách & Cương lĩnh</h4>
            <ul className="policy-list">
              {candidate.policies.map((policy, idx) => (
                <li key={idx}>{policy}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="details-actions">
        <Button variant="ghost" onClick={onClose}>Đóng</Button>
        <Button variant="primary" onClick={onConfirm}>Bỏ phiếu cho ứng viên này</Button>
      </div>
    </div>
  </Modal>
  );
};

CandidateDetailModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  candidate: PropTypes.shape({
    candidateId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    name: PropTypes.string,
    party: PropTypes.string,
    age: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    bio: PropTypes.string,
    image: PropTypes.string,
    policies: PropTypes.arrayOf(PropTypes.string),
  }).isRequired,
  onConfirm: PropTypes.func.isRequired,
};

CandidateCard.propTypes = {
  candidate: PropTypes.shape({
    candidateId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    name: PropTypes.string,
    party: PropTypes.string,
    age: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    bio: PropTypes.string,
    image: PropTypes.string,
    policies: PropTypes.arrayOf(PropTypes.string),
  }).isRequired,
  isSelected: PropTypes.bool,
  onSelect: PropTypes.func,
  viewMode: PropTypes.oneOf(['grid', 'list']),
};

export default CandidateCard;