import PropTypes from 'prop-types';
import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import './Chart.css'; // Sử dụng chung file CSS với BarChart

const LineChart = ({ 
  data = [], 
  dataKey = 'value', 
  xKey = 'name', 
  colors = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444'] 
}) => {
  
  // Chuẩn hóa dataKey thành mảng để xử lý thống nhất
  const lines = Array.isArray(dataKey) ? dataKey : [dataKey];

  return (
    <div className="chart-container">
      <ResponsiveContainer width="100%" height={300}>
        <RechartsLineChart
          data={data}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          {/* Lưới ngang mờ, bỏ lưới dọc */}
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          
          <XAxis 
            dataKey={xKey} 
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#6b7280', fontSize: 12 }}
            dy={10}
          />
          
          <YAxis 
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#6b7280', fontSize: 12 }}
          />
          
          {/* Tooltip sẽ tự động nhận style từ Chart.css global overrides */}
          <Tooltip 
            cursor={{ stroke: '#9ca3af', strokeWidth: 1, strokeDasharray: '4 4' }}
          />
          
          <Legend 
            wrapperStyle={{ paddingTop: '20px' }}
            iconType="plainline"
          />

          {lines.map((key, index) => (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              stroke={colors[index % colors.length]}
              strokeWidth={3} // Đường đậm hơn một chút cho hiện đại
              dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} // Dot trắng viền màu
              activeDot={{ r: 6, strokeWidth: 0 }} // Dot khi hover lớn hơn
              animationDuration={1500}
            />
          ))}
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
};

LineChart.propTypes = {
  data: PropTypes.array.isRequired,
  dataKey: PropTypes.oneOfType([PropTypes.string, PropTypes.array]),
  xKey: PropTypes.string,
  colors: PropTypes.array,
};

export default LineChart;