import PropTypes from 'prop-types';
import { 
  PieChart as RechartsPieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Legend, 
  Tooltip 
} from 'recharts';
import './Chart.css'; // Sử dụng chung file CSS với BarChart/LineChart

// Bảng màu chuẩn Indigo/Emerald/Amber...
const DEFAULT_COLORS = [
  '#4f46e5', '#10b981', '#f59e0b', '#ef4444', 
  '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'
];

const PieChart = ({ 
  data = [], 
  dataKey = 'value', 
  nameKey = 'name',
  colors = DEFAULT_COLORS 
}) => {
  return (
    <div className="chart-container">
      <ResponsiveContainer width="100%" height={300}>
        <RechartsPieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}  // Tạo lỗ rỗng ở giữa (Donut chart)
            outerRadius={100}
            paddingAngle={4}  // Khoảng cách giữa các miếng
            cornerRadius={6}  // Bo tròn góc các miếng
            dataKey={dataKey}
            nameKey={nameKey}
          >
            {data.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={colors[index % colors.length]}
                stroke="none" // Bỏ viền trắng mặc định
              />
            ))}
          </Pie>
          
          {/* Tooltip tự động nhận style từ Chart.css */}
          <Tooltip />
          
          <Legend 
            wrapperStyle={{ paddingTop: '20px' }}
            iconType="circle"
            layout="vertical"
            verticalAlign="middle"
            align="right"
          />
        </RechartsPieChart>
      </ResponsiveContainer>
    </div>
  );
};

PieChart.propTypes = {
  data: PropTypes.arrayOf(PropTypes.object).isRequired,
  dataKey: PropTypes.string,
  nameKey: PropTypes.string,
  colors: PropTypes.arrayOf(PropTypes.string),
};

export default PieChart;