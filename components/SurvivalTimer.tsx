import React, { useEffect, useState } from 'react';
import { Skull, Clock, AlertTriangle } from 'lucide-react';

interface SurvivalTimerProps {
  minutes: number;
}

const SurvivalTimer: React.FC<SurvivalTimerProps> = ({ minutes }) => {
  const [timeLeft, setTimeLeft] = useState(minutes * 60); // seconds

  useEffect(() => {
    setTimeLeft(minutes * 60);
  }, [minutes]);

  useEffect(() => {
    if (timeLeft <= 0) return;
    const interval = setInterval(() => {
      setTimeLeft(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft]);

  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = Math.floor(totalSeconds % 60);
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const isCritical = minutes < 60; // Less than an hour is critical

  return (
    <div className={`relative overflow-hidden rounded-xl border-2 p-6 backdrop-blur-md transition-all duration-500 ${
      isCritical 
        ? 'border-neon-red bg-red-950/30 shadow-[0_0_30px_rgba(255,42,109,0.3)]' 
        : 'border-neon-yellow bg-yellow-950/30 shadow-[0_0_30px_rgba(252,238,10,0.2)]'
    }`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-mono font-bold uppercase tracking-widest flex items-center gap-2">
          {isCritical ? <Skull className="w-6 h-6 animate-pulse" /> : <AlertTriangle className="w-6 h-6" />}
          Est. Life Support
        </h3>
        <span className="text-xs font-mono opacity-70 animate-pulse">
          {isCritical ? 'CRITICAL FAILURE IMMINENT' : 'DEGRADING RAPIDLY'}
        </span>
      </div>
      
      <div className="text-center">
        <div className={`text-6xl font-mono font-black tracking-tighter tabular-nums ${
          isCritical ? 'text-neon-red animate-pulse-fast' : 'text-neon-yellow'
        }`}>
          {formatTime(timeLeft)}
        </div>
        <p className="text-sm mt-2 text-gray-400 font-mono">TIME UNTIL TOXIC SATURATION</p>
      </div>

      {/* Background Grid Effect */}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(rgba(18,18,18,0)_1px,transparent_1px),linear-gradient(90deg,rgba(18,18,18,0)_1px,transparent_1px)] bg-[size:20px_20px] opacity-20"></div>
    </div>
  );
};

export default SurvivalTimer;