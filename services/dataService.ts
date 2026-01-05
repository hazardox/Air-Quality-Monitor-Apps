import { Device, SensorReading, CO2_THRESHOLDS, TVOC_THRESHOLDS } from '../types';

// Helper to generate mock data if no sheet is provided
export const generateMockDevices = (): Device[] => {
  const now = Date.now();
  const devices: Device[] = [
    {
      id: 'MARS-ALPHA-01',
      name: 'Mars Habitat Alpha',
      location: 'Sector 7G',
      status: 'nominal',
      history: [],
      lastReading: { timestamp: now, eCO2: 420, TVOC: 15 },
      predictedSurvivalTimeMinutes: null,
    },
    {
      id: 'MARS-BETA-02',
      name: 'Mars Greenhouse B',
      location: 'Sector 3A',
      status: 'warning',
      history: [],
      lastReading: { timestamp: now, eCO2: 1100, TVOC: 300 },
      predictedSurvivalTimeMinutes: null,
    },
    {
      id: 'MARS-ENG-03',
      name: 'Reactor Cooling',
      location: 'Engineering Sub-Level',
      status: 'critical',
      history: [],
      lastReading: { timestamp: now, eCO2: 4500, TVOC: 1200 },
      predictedSurvivalTimeMinutes: 120, // Calculated later
    },
  ];

  // Fill history
  devices.forEach(d => {
    const history: SensorReading[] = [];
    let currentCO2 = d.lastReading.eCO2;
    let currentTVOC = d.lastReading.TVOC;

    for (let i = 20; i >= 0; i--) {
      // Simulate some drift
      currentCO2 = Math.max(400, currentCO2 + (Math.random() - 0.5) * 50);
      currentTVOC = Math.max(0, currentTVOC + (Math.random() - 0.5) * 20);
      
      history.unshift({
        timestamp: now - i * 60000, // 1 minute intervals
        eCO2: Math.round(currentCO2),
        TVOC: Math.round(currentTVOC),
      });
    }
    d.history = history;
    d.lastReading = history[history.length - 1];
    d.status = determineStatus(d.lastReading.eCO2, d.lastReading.TVOC);
    d.predictedSurvivalTimeMinutes = calculateSurvivalTime(d.history);
  });

  return devices;
};

const determineStatus = (co2: number, tvoc: number): 'nominal' | 'warning' | 'critical' => {
  if (co2 > CO2_THRESHOLDS.CRITICAL || tvoc > TVOC_THRESHOLDS.CRITICAL) return 'critical';
  if (co2 > CO2_THRESHOLDS.WARNING || tvoc > TVOC_THRESHOLDS.WARNING) return 'warning';
  return 'nominal';
};

// Simple linear regression to find slope
const calculateSlope = (readings: SensorReading[]): number => {
  if (readings.length < 2) return 0;
  
  // Use last 10 readings or all if fewer
  const subset = readings.slice(-10);
  const n = subset.length;
  
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
  const startObj = subset[0];
  
  for (let i = 0; i < n; i++) {
    const x = (subset[i].timestamp - startObj.timestamp) / 60000; // Minutes
    const y = subset[i].eCO2;
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
  }
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  return slope; // ppm per minute
};

const calculateSurvivalTime = (history: SensorReading[]): number | null => {
  const last = history[history.length - 1];
  
  // If we are below warning levels, assume indefinitely safe
  if (last.eCO2 < CO2_THRESHOLDS.WARNING) return null;

  const slope = calculateSlope(history);
  
  if (slope <= 0) return null; // Levels are stable or decreasing

  // Time to reach FATAL limit (incapacitation)
  const remainingPPM = CO2_THRESHOLDS.FATAL - last.eCO2;
  const minutesLeft = remainingPPM / slope;
  
  // Return positive value or 0 if already exceeded
  return minutesLeft > 0 ? minutesLeft : 0;
};

export const parseGoogleSheetCSV = async (csvText: string): Promise<Device[]> => {
  const lines = csvText.split('\n');
  const devicesMap = new Map<string, Device>();
  
  // Expected Header from Screenshot: Timestamp, Team_ID, eCO2_Value, TVOC_Value
  // Row 0 is header, start at 1
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    // Handle CSV split respecting quotes
    const parts = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/); 
    
    // We need at least 4 columns based on the screenshot
    if (parts.length < 4) continue;

    const [timeStr, teamId, co2Str, tvocStr] = parts.map(p => p.replace(/^"|"$/g, ''));
    
    const timestamp = new Date(timeStr).getTime();
    const eCO2 = parseInt(co2Str, 10);
    const TVOC = parseInt(tvocStr, 10);

    // Skip invalid rows
    if (isNaN(timestamp) || isNaN(eCO2) || isNaN(TVOC)) continue;

    // Map 'Team_ID' to our Device ID concepts
    const id = teamId || 'Unknown_Device';
    const name = teamId ? teamId.replace(/_/g, ' ') : 'Unknown Device';

    if (!devicesMap.has(id)) {
      devicesMap.set(id, {
        id,
        name,
        location: 'Mars Colony Outpost', // Default location as it's not in the CSV
        status: 'nominal',
        history: [],
        lastReading: { timestamp: 0, eCO2: 0, TVOC: 0 },
        predictedSurvivalTimeMinutes: null,
      });
    }

    const device = devicesMap.get(id)!;
    device.history.push({ timestamp, eCO2, TVOC });
  }

  // Finalize devices
  return Array.from(devicesMap.values()).map(device => {
    // Sort history by timestamp ascending
    device.history.sort((a, b) => a.timestamp - b.timestamp);
    
    if (device.history.length > 0) {
        device.lastReading = device.history[device.history.length - 1];
        device.status = determineStatus(device.lastReading.eCO2, device.lastReading.TVOC);
        device.predictedSurvivalTimeMinutes = calculateSurvivalTime(device.history);
    }
    
    return device;
  });
};

export const fetchSheetData = async (sheetId: string): Promise<Device[]> => {
  // Use Google Visualization API to get CSV
  // This endpoint works for public sheets or those accessible by the user
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to fetch sheet");
  const text = await response.text();
  return parseGoogleSheetCSV(text);
};