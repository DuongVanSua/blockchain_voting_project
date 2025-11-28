import PropTypes from 'prop-types';
import './ProgressBar.css';

const ProgressBar = ({ value = 0, max = 100, label, showPercentage = true, variant = 'primary' }) => {
  const percentage = Math.min((value / max) * 100, 100);

  return (
    <div className="progress-bar-wrapper">
      {label && (
        <div className="progress-bar-label">
          <span>{label}</span>
          {showPercentage && <span>{Math.round(percentage)}%</span>}
        </div>
      )}
      <div className="progress-bar">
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
  variant: PropTypes.string,
};

export default ProgressBar;

