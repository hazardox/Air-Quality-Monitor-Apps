import React, { useState, useEffect, useCallback } from 'react';
import { fetchSheetData, generateMockDevices } from './services/dataService';
import { analyzeAirQuality } from './services/geminiService';
import { Device, AnalysisResponse } from './types';
import DeviceCard from './components/DeviceCard';
import SurvivalTimer from './components/SurvivalTimer';
import { Cpu, RefreshCw, AlertOctagon, Terminal, Play, Radio } from 'lucide-react';

export default function App() {
  const [sheetId, setSheetId] = useState<string>('');
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [mode, setMode] = useState<'demo' | 'live'>('demo');

  // Initial Load
  useEffect(() => {
    loadData();
    // Auto refresh every 30 seconds for effect
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, [mode, sheetId]);

  const loadData = async () => {
    setLoading(true);
    try {
      let data: Device[] = [];
      if (mode === 'live' && sheetId) {
        data = await fetchSheetData(sheetId);
      } else {
        // If demo or no sheet ID, generate/update mock data
        data = generateMockDevices();
      }
      setDevices(data);
      setLastUpdated(new Date());
    } catch (error) {
      console.error("Failed to load data", error);
      // Don't fallback to mock automatically on ID error, let user know
      if (mode === 'live') {
         alert("Could not load Google Sheet. Ensure it is public or you have access, and the ID is correct.");
         setMode('demo');
         setDevices(generateMockDevices());
      } else {
         setDevices(generateMockDevices());
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRunAnalysis = async () => {
    if (devices.length === 0) return;
    setAnalyzing(true);
    const result = await analyzeAirQuality(devices);
    setAnalysis(result);
    setAnalyzing(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    // Try to extract ID from URL if user pastes full link
    // Regex matches /d/([ID])
    const match = val.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (match && match[1]) {
        setSheetId(match[1]);
    } else {
        setSheetId(val);
    }
  };

  const criticalDevice = devices.find(d => d.predictedSurvivalTimeMinutes !== null && d.predictedSurvivalTimeMinutes > 0);
  const survivalTime = criticalDevice?.predictedSurvivalTimeMinutes || null;

  return (
    <div className="min-h-screen bg-space-900 text-white p-4 md:p-8 font-sans selection:bg-neon-blue selection:text-black">
      {/* Header */}
      <header className="max-w-7xl mx-auto mb-8 flex flex-col md:flex-row justify-between items-center border-b border-space-700 pb-6 gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-neon-blue/10 rounded-lg flex items-center justify-center border border-neon-blue/50 shadow-[0_0_15px_rgba(0,240,255,0.3)]">
            <Radio className="w-6 h-6 text-neon-blue animate-pulse" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tighter uppercase font-mono">
              Orbital<span className="text-neon-blue">Air</span>
            </h1>
            <div className="flex items-center gap-2 text-xs font-mono text-gray-400">
              <span className="w-2 h-2 rounded-full bg-neon-green animate-pulse"></span>
              SYSTEM ONLINE // {lastUpdated.toLocaleTimeString()}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-space-800 p-2 rounded-lg border border-space-700">
          <input 
            type="text" 
            placeholder="Paste Google Sheet Link or ID" 
            className="bg-space-900 border border-space-700 rounded px-3 py-2 text-sm focus:outline-none focus:border-neon-blue w-48 md:w-80 font-mono text-gray-300 placeholder-gray-600"
            value={sheetId}
            onChange={handleInputChange}
          />
          <button 
            onClick={() => {
              if (sheetId) {
                setMode('live');
                loadData();
              } else {
                setMode('demo');
                loadData();
              }
            }}
            className="bg-space-700 hover:bg-space-600 px-4 py-2 rounded text-sm font-bold flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            {mode === 'live' ? <RefreshCw className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {mode === 'live' ? 'REFRESH' : 'DEMO'}
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Stats & Survival */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Survival Widget - Only shows if there's a critical prediction */}
          {survivalTime !== null && (
            <div className="animate-in fade-in slide-in-from-top-4 duration-700">
              <SurvivalTimer minutes={survivalTime} />
            </div>
          )}

          {/* Grid of Devices */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {loading ? (
              <div className="col-span-2 flex justify-center py-20">
                <div className="w-8 h-8 border-4 border-neon-blue border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : (
              devices.map(device => (
                <DeviceCard key={device.id} device={device} />
              ))
            )}
          </div>
        </div>

        {/* Right Column: AI Analysis */}
        <div className="space-y-6">
          <div className="bg-space-800/80 rounded-xl border border-space-700 p-6 sticky top-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold font-mono flex items-center gap-2">
                <Cpu className="w-5 h-5 text-neon-blue" />
                AI CORE
              </h2>
              {analyzing && <span className="text-xs text-neon-blue animate-pulse font-mono">PROCESSING...</span>}
            </div>

            {!analysis ? (
              <div className="text-center py-10 space-y-4">
                <div className="w-16 h-16 bg-space-900 rounded-full mx-auto flex items-center justify-center border border-space-700">
                  <Terminal className="w-8 h-8 text-gray-600" />
                </div>
                <p className="text-sm text-gray-500 font-mono">Awaiting manual query protocol.</p>
                <button 
                  onClick={handleRunAnalysis}
                  disabled={analyzing}
                  className="w-full bg-neon-blue/10 hover:bg-neon-blue/20 text-neon-blue border border-neon-blue/50 font-bold py-3 px-4 rounded transition-all hover:shadow-[0_0_20px_rgba(0,240,255,0.2)]"
                >
                  INITIATE ANALYSIS
                </button>
              </div>
            ) : (
              <div className="space-y-6 animate-in fade-in duration-500">
                <div className={`p-4 rounded-lg border-l-4 ${
                  analysis.severity === 'high' ? 'bg-red-950/30 border-neon-red' : 
                  analysis.severity === 'medium' ? 'bg-yellow-950/30 border-neon-yellow' : 
                  'bg-blue-950/30 border-neon-blue'
                }`}>
                  <h3 className="text-sm font-bold uppercase tracking-wider mb-2 opacity-70">Status Report</h3>
                  <p className="font-mono text-sm leading-relaxed">
                    "{analysis.message}"
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase text-gray-500 mb-3 tracking-wider">Recommended Protocols</h3>
                  <ul className="space-y-2 mt-2">
                     {analysis.actionItems.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-3 text-sm font-mono bg-space-900/50 p-3 rounded border border-space-700/50">
                         <AlertOctagon className="w-4 h-4 text-neon-yellow shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button 
                  onClick={handleRunAnalysis}
                  className="w-full text-xs text-gray-500 hover:text-white underline decoration-dashed underline-offset-4 transition-colors text-center"
                >
                  RE-EVALUATE TELEMETRY
                </button>
              </div>
            )}
          </div>
        </div>

      </main>
    </div>
  );
}