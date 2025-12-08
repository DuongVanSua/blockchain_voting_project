import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import PropTypes from 'prop-types';
import './Chart.css';

const BarChart = ({ 
  data = [], 
  dataKey = 'value', 
  xKey = 'name', 
  colors = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444'] // Indigo, Emerald, Amber, Red
}) => {
  
  // Chuẩn hóa dataKey thành mảng để xử lý thống nhất logic render
  const bars = Array.isArray(dataKey) ? dataKey : [dataKey];

  return (
    <div className="chart-container">
      <ResponsiveContainer width="100%" height={300}>
        <RechartsBarChart
          data={data}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          {/* Lưới ngang mờ, bỏ lưới dọc để thoáng mắt */}
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
          
          {/* Trục X: Bỏ đường kẻ trục, giữ lại tick */}
          <XAxis 
            dataKey={xKey} 
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#6b7280', fontSize: 12 }}
            dy={10}
          />
          
          {/* Trục Y: Bỏ đường kẻ trục */}
          <YAxis 
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#6b7280', fontSize: 12 }}
          />
          
          {/* Tooltip: Style card đổ bóng, bo góc */}
          <Tooltip 
            cursor={{ fill: '#eef2ff', opacity: 0.5 }} // Hiệu ứng hover cột màu Indigo nhạt
            contentStyle={{
              backgroundColor: '#fff',
              border: 'none',
              borderRadius: '12px',
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
              padding: '12px'
            }}
            itemStyle={{ fontSize: '13px', fontWeight: 500 }}
            labelStyle={{ color: '#6b7280', marginBottom: '8px', fontSize: '12px' }}
          />
          
          <Legend 
            wrapperStyle={{ paddingTop: '20px' }}
            iconType="circle"
          />

          {/* Render các cột dữ liệu */}
          {bars.map((key, index) => (
            <Bar
              key={key}
              dataKey={key}
              fill={colors[index % colors.length]}
              radius={[4, 4, 0, 0]} // Bo tròn nhẹ đầu cột
              barSize={40} // Độ rộng cột cố định (tùy chọn)
              animationDuration={1500}
            />
          ))}
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
};

BarChart.propTypes = {
  data: PropTypes.array.isRequired,
  dataKey: PropTypes.oneOfType([PropTypes.string, PropTypes.array]),
  xKey: PropTypes.string,
  colors: PropTypes.array,
};

export default BarChart;