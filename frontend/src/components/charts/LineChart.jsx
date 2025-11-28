import { LineChart as RechartsLineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import PropTypes from 'prop-types';
import './Chart.css';

const LineChart = ({ data = [], dataKey = 'value', xKey = 'name', colors = ['#2563eb'] }) => {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <RechartsLineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey={xKey} />
        <YAxis />
        <Tooltip />
        <Legend />
        {Array.isArray(dataKey) ? (
          dataKey.map((key, index) => (
            <Line 
              key={key} 
              type="monotone" 
              dataKey={key} 
              stroke={colors[index % colors.length]} 
              strokeWidth={2}
            />
          ))
        ) : (
          <Line type="monotone" dataKey={dataKey} stroke={colors[0]} strokeWidth={2} />
        )}
      </RechartsLineChart>
    </ResponsiveContainer>
  );
};

LineChart.propTypes = {
  data: PropTypes.array.isRequired,
  dataKey: PropTypes.oneOfType([PropTypes.string, PropTypes.array]),
  xKey: PropTypes.string,
  colors: PropTypes.array,
};

export default LineChart;

