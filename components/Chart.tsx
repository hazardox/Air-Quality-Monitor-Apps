import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { SensorReading, CO2_THRESHOLDS } from '../types';

interface ChartProps {
  data: SensorReading[];
  color: string;
  dataKey: 'eCO2' | 'TVOC';
  label: string;
  threshold?: number;
}

const Chart: React.FC<ChartProps> = ({ data, color, dataKey, label, threshold }) => {
  const formattedData = data.map(d => ({
    ...d,
    time: new Date(d.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }));

  return (
    <div className="h-48 w-full mt-4">
      <h4 className="text-xs font-mono uppercase text-gray-500 mb-2">{label} Trend</h4>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={formattedData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#23263a" />
          <XAxis 
            dataKey="time" 
            stroke="#6b7280" 
            tick={{fontSize: 10}} 
            tickLine={false}
          />
          <YAxis 
            stroke="#6b7280" 
            tick={{fontSize: 10}} 
            tickLine={false}
            domain={['auto', 'auto']}
          />
          <Tooltip 
            contentStyle={{ backgroundColor: '#0b0c15', borderColor: '#23263a', fontSize: '12px' }}
            itemStyle={{ color: color }}
          />
          {threshold && (
            <ReferenceLine y={threshold} stroke="#ef4444" strokeDasharray="3 3" />
          )}
          <Line 
            type="monotone" 
            dataKey={dataKey} 
            stroke={color} 
            strokeWidth={2} 
            dot={false} 
            activeDot={{ r: 4 }}
            isAnimationActive={true}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default Chart;