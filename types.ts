export interface SensorReading {
  timestamp: number;
  eCO2: number; // ppm
  TVOC: number; // ppb
}

export interface Device {
  id: string;
  name: string;
  location: string;
  status: 'nominal' | 'warning' | 'critical';
  history: SensorReading[];
  lastReading: SensorReading;
  predictedSurvivalTimeMinutes: number | null; // Null if safe
}

export enum AnalysisType {
  STATUS_REPORT = 'STATUS_REPORT',
  EMERGENCY_PROTOCOL = 'EMERGENCY_PROTOCOL'
}

export interface AnalysisResponse {
  message: string;
  actionItems: string[];
  severity: 'low' | 'medium' | 'high';
}

export const CO2_THRESHOLDS = {
  WARNING: 1000,
  CRITICAL: 2000,
  FATAL: 50000, // Theoretical instant incapacitation/death for calculation purposes
};

export const TVOC_THRESHOLDS = {
  WARNING: 250,
  CRITICAL: 2000,
};