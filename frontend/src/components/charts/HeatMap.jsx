import PropTypes from 'prop-types';
import './HeatMap.css';

const HeatMap = ({ data, regions, onRegionClick }) => {
  // Generate heatmap colors based on vote density
  const getColorIntensity = (votes, maxVotes) => {
    if (!votes || votes === 0) return 0;
    const intensity = Math.min((votes / maxVotes) * 100, 100);
    return intensity;
  };

  const maxVotes = Math.max(...(data?.map(d => d.votes) || [0]));

  return (
    <div className="heatmap-container">
      <div className="heatmap-grid">
        {regions?.map((region, index) => {
          const regionData = data?.find(d => d.regionId === region.id) || { votes: 0 };
          const intensity = getColorIntensity(regionData.votes, maxVotes);
          
          return (
            <div
              key={region.id || index}
              className="heatmap-cell"
              style={{
                backgroundColor: `rgba(37, 99, 235, ${0.2 + (intensity / 100) * 0.8})`,
                cursor: onRegionClick ? 'pointer' : 'default',
              }}
              onClick={() => onRegionClick && onRegionClick(region, regionData)}
              title={`${region.name}: ${regionData.votes || 0} phiếu`}
            >
              <div className="heatmap-label">{region.name}</div>
              <div className="heatmap-value">{regionData.votes || 0}</div>
            </div>
          );
        })}
      </div>
      
      <div className="heatmap-legend">
        <span className="legend-label">Mật độ bỏ phiếu:</span>
        <div className="legend-gradient">
          <span>Thấp</span>
          <div className="gradient-bar" />
          <span>Cao</span>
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

