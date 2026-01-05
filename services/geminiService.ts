import { GoogleGenAI } from "@google/genai";
import { Device, AnalysisResponse, CO2_THRESHOLDS } from '../types';

export const analyzeAirQuality = async (devices: Device[]): Promise<AnalysisResponse> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    return {
      message: "AI Module Offline: API Key Missing.",
      actionItems: ["Check configuration"],
      severity: "low"
    };
  }

  const criticalDevices = devices.filter(d => d.status === 'critical');
  const warningDevices = devices.filter(d => d.status === 'warning');

  // Construct a concise context for the AI
  const promptContext = `
  Current Telemetry Data:
  ${devices.map(d => 
    `- ${d.name} (${d.location}): CO2 ${d.lastReading.eCO2} ppm, TVOC ${d.lastReading.TVOC} ppb. Status: ${d.status}. Survival Est: ${d.predictedSurvivalTimeMinutes ? d.predictedSurvivalTimeMinutes.toFixed(0) + ' min' : 'Stable'}`
  ).join('\n')}

  CO2 Thresholds: Warning > ${CO2_THRESHOLDS.WARNING}, Critical > ${CO2_THRESHOLDS.CRITICAL}.
  
  Role: You are the central AI computer of a space station.
  Task: Analyze the air quality data. If levels are high, calculate the urgency.
  Output Format: JSON only.
  Schema:
  {
    "message": "A short, sci-fi style status report (max 2 sentences).",
    "actionItems": ["List of 3 specific actions for the crew (e.g., 'Check Scrubbers', 'Seal Section')"],
    "severity": "low" | "medium" | "high"
  }
  `;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: promptContext,
      config: {
        responseMimeType: "application/json",
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as AnalysisResponse;
    }
    throw new Error("Empty response");
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return {
      message: "Communication Interference: Unable to process telemetry.",
      actionItems: ["Manual check required"],
      severity: "medium"
    };
  }
};