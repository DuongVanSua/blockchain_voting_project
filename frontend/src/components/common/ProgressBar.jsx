import PropTypes from 'prop-types';
import './ProgressBar.css';

const ProgressBar = ({ 
  value = 0, 
  max = 100, 
  label, 
  showPercentage = true, 
  variant = 'primary',
  className = '' 
}) => {
  // Đảm bảo phần trăm luôn nằm trong khoảng 0-100
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  return (
    <div className={`progress-bar-wrapper ${className}`}>
      {(label || showPercentage) && (
        <div className="progress-bar-header">
          {label && <span className="progress-bar-label">{label}</span>}
          {showPercentage && (
            <span className="progress-bar-percentage">
              {Math.round(percentage)}%
            </span>
          )}
        </div>
      )}
      
      <div 
        className="progress-bar-track"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
      >
        <div
          className={`progress-bar-fill progress-bar-${variant}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

ProgressBar.propTypes = {
  value: PropTypes.number,
  max: PropTypes.number,
  label: PropTypes.string,
  showPercentage: PropTypes.bool,
  variant: PropTypes.oneOf(['primary', 'success', 'warning', 'error']),
  className: PropTypes.string,
};

export default ProgressBar;