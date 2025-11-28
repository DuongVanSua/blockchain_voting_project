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

  if (viewMode === 'list') {
    return (
      <div 
        className={`candidate-card-list ${isSelected ? 'selected' : ''}`}
        onClick={() => onSelect && onSelect(candidate)}
      >
        <div className="candidate-avatar-list">
          {candidate.image ? (
            <img src={candidate.image} alt={candidate.name} />
          ) : (
            <div className="avatar-placeholder">{candidate.name?.charAt(0) || '?'}</div>
          )}
        </div>
        <div className="candidate-info-list">
          <h4>{candidate.name}</h4>
          <p className="candidate-party">{candidate.party || 'Độc lập'}</p>
          {candidate.age && <span className="candidate-age">{candidate.age} tuổi</span>}
        </div>
        <div className="candidate-actions-list">
          <Button 
            variant="outline" 
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              setShowDetails(true);
            }}
          >
            Chi tiết
          </Button>
          <div className="radio-select">
            <input 
              type="radio" 
              checked={isSelected}
              onChange={() => onSelect && onSelect(candidate)}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Card 
        className={`candidate-card ${isSelected ? 'selected' : ''}`}
        onClick={() => onSelect && onSelect(candidate)}
      >
        <div className="candidate-avatar">
          {candidate.image ? (
            <img src={candidate.image} alt={candidate.name} />
          ) : (
            <div className="avatar-placeholder">{candidate.name?.charAt(0) || '?'}</div>
          )}
          {isSelected && (
            <div className="selected-badge">
              ✓
            </div>
          )}
        </div>
        <div className="candidate-info">
          <h4 className="candidate-name">{candidate.name}</h4>
          <p className="candidate-party">{candidate.party || 'Độc lập'}</p>
          {candidate.age && (
            <span className="candidate-age">{candidate.age} tuổi</span>
          )}
        </div>
        <div className="candidate-actions">
          <Button 
            variant="outline" 
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              setShowDetails(true);
            }}
          >
            Xem chi tiết
          </Button>
        </div>
      </Card>

      <Modal
        isOpen={showDetails}
        onClose={() => setShowDetails(false)}
        title={`Thông tin ứng viên: ${candidate.name}`}
        size="medium"
      >
        <div className="candidate-details">
          <div className="details-avatar">
            {candidate.image ? (
              <img src={candidate.image} alt={candidate.name} />
            ) : (
              <div className="avatar-placeholder-large">{candidate.name?.charAt(0) || '?'}</div>
            )}
          </div>
          <div className="details-info">
            <h3>{candidate.name}</h3>
            <p><strong>Đảng phái:</strong> {candidate.party || 'Độc lập'}</p>
            {candidate.age && <p><strong>Tuổi:</strong> {candidate.age}</p>}
            {candidate.bio && (
              <div className="details-bio">
                <h4>Tiểu sử</h4>
                <p>{candidate.bio}</p>
              </div>
            )}
            {candidate.policies && (
              <div className="details-policies">
                <h4>Chính sách</h4>
                <ul>
                  {candidate.policies.map((policy, idx) => (
                    <li key={idx}>{policy}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div className="details-actions">
            <Button 
              variant="primary" 
              size="medium"
              onClick={() => {
                onSelect && onSelect(candidate);
                setShowDetails(false);
              }}
            >
              Chọn ứng viên này
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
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

