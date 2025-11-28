import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import PropTypes from 'prop-types';
import './Chart.css';

const BarChart = ({ data = [], dataKey = 'value', xKey = 'name', colors = ['#2563eb'] }) => {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <RechartsBarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey={xKey} />
        <YAxis />
        <Tooltip />
        <Legend />
        {Array.isArray(dataKey) ? (
          dataKey.map((key, index) => (
            <Bar key={key} dataKey={key} fill={colors[index % colors.length]} />
          ))
        ) : (
          <Bar dataKey={dataKey} fill={colors[0]} />
        )}
      </RechartsBarChart>
    </ResponsiveContainer>
  );
};

BarChart.propTypes = {
  data: PropTypes.array.isRequired,
  dataKey: PropTypes.oneOfType([PropTypes.string, PropTypes.array]),
  xKey: PropTypes.string,
  colors: PropTypes.array,
};

export default BarChart;

