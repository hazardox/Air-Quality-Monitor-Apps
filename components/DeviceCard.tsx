import React from 'react';
import { Device, CO2_THRESHOLDS } from '../types';
import { Activity, Wind, AlertCircle } from 'lucide-react';
import Chart from './Chart';

interface DeviceCardProps {
  device: Device;
}

const DeviceCard: React.FC<DeviceCardProps> = ({ device }) => {
  const { lastReading, status } = device;
  
  const statusColors = {
    nominal: 'border-neon-blue/30 bg-space-800/50 shadow-neon-blue/5',
    warning: 'border-neon-yellow/30 bg-yellow-950/20 shadow-neon-yellow/5',
    critical: 'border-neon-red/50 bg-red-950/20 shadow-neon-red/10 animate-[pulse_3s_infinite]',
  };

  const textColors = {
    nominal: 'text-neon-blue',
    warning: 'text-neon-yellow',
    critical: 'text-neon-red',
  };

  return (
    <div className={`rounded-xl border p-6 backdrop-blur-sm transition-all hover:scale-[1.01] ${statusColors[status]}`}>
      <div className="flex justify-between items-start mb-4">
        <div>
          <h2 className="text-xl font-bold font-mono tracking-tight text-white flex items-center gap-2">
            <Activity className="w-5 h-5 opacity-70" />
            {device.name}
          </h2>
          <p className="text-sm text-gray-400 font-mono mt-1">{device.location.toUpperCase()}</p>
        </div>
        <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest border ${
          status === 'nominal' ? 'border-neon-blue text-neon-blue bg-neon-blue/10' :
          status === 'warning' ? 'border-neon-yellow text-neon-yellow bg-neon-yellow/10' :
          'border-neon-red text-neon-red bg-neon-red/10 animate-pulse'
        }`}>
          {status}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-space-900/50 rounded-lg p-3 border border-space-700">
          <div className="flex items-center gap-2 mb-1">
            <Wind className="w-4 h-4 text-gray-400" />
            <span className="text-xs text-gray-400 font-mono">eCO2</span>
          </div>
          <div className={`text-2xl font-mono font-bold ${
            lastReading.eCO2 > CO2_THRESHOLDS.WARNING ? 'text-neon-red' : 'text-white'
          }`}>
            {lastReading.eCO2} <span className="text-xs opacity-50">ppm</span>
          </div>
        </div>

        <div className="bg-space-900/50 rounded-lg p-3 border border-space-700">
          <div className="flex items-center gap-2 mb-1">
            <AlertCircle className="w-4 h-4 text-gray-400" />
            <span className="text-xs text-gray-400 font-mono">TVOC</span>
          </div>
          <div className="text-2xl font-mono font-bold text-white">
            {lastReading.TVOC} <span className="text-xs opacity-50">ppb</span>
          </div>
        </div>
      </div>

      <Chart 
        data={device.history} 
        dataKey="eCO2" 
        color={status === 'nominal' ? '#00f0ff' : '#ff2a6d'} 
        label="CO2 Saturation"
        threshold={CO2_THRESHOLDS.WARNING}
      />
    </div>
  );
};

export default DeviceCard;