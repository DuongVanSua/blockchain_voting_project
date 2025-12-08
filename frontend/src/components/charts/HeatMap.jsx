import PropTypes from 'prop-types';
import './HeatMap.css';

const HeatMap = ({ data = [], regions = [], onRegionClick }) => {
  const maxVotes = Math.max(...(data.map(d => d.votes) || [0]), 1);

  const getBackgroundColor = (votes) => {
    if (!votes) return 'rgba(79, 70, 229, 0.03)';
    const intensity = (votes / maxVotes);
    return `rgba(79, 70, 229, ${0.1 + intensity * 0.8})`;
  };

  return (
    <div className="heatmap-container">
      <div className="heatmap-header">
        <h3 className="heatmap-title">Bản đồ phân bổ phiếu bầu</h3>
      </div>

      <div className="heatmap-grid">
        {regions.map((region) => {
          const regionData = data.find(d => d.regionId === region.id) || { votes: 0 };
          
          return (
            <div
              key={region.id}
              className={`heatmap-cell ${onRegionClick ? 'clickable' : ''}`}
              style={{ backgroundColor: getBackgroundColor(regionData.votes) }}
              onClick={() => onRegionClick && onRegionClick(region, regionData)}
              title={`${region.name}: ${regionData.votes.toLocaleString()} phiếu`}
            >
              <div className="heatmap-info">
                <span className="heatmap-label">{region.name}</span>
                <span className="heatmap-value">
                  {regionData.votes > 0 ? regionData.votes.toLocaleString() : '-'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      
      <div className="heatmap-legend">
        <span className="legend-label">Mật độ:</span>
        <div className="legend-scale">
          <span className="legend-text">Thấp</span>
          <div className="gradient-bar" />
          <span className="legend-text">Cao</span>
        </div>
      </div>
    </div>
  );
};

HeatMap.propTypes = {
  data: PropTypes.arrayOf(
    PropTypes.shape({
      regionId: PropTypes.string.isRequired,
      votes: PropTypes.number.isRequired,
    })
  ),
  regions: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
    })
  ),
  onRegionClick: PropTypes.func,
};

export default HeatMap;