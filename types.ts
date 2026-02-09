
export interface GenAIBlob {
  data: string;
  mimeType: string;
}

export type AppMode = 'landing' | 'home' | 'vibecheck' | 'panicroom' | 'thespill' | 'settings';

export interface AnalysisResult {
  verdict: 'safe' | 'suspicious' | 'malicious';
  title: string;
  analysis: string;
  advice: string;
  extractedDomain: string;
  threatType?: string;
  humanCheckQuestion?: string;
}

export interface TriageData {
  incidentType?: string;
  platform?: string;
  actionTaken?: string[];
  location?: string;
}

export interface IncidentPacket {
  id: string;
  date: string;
  type: string;
  platform: string;
  report: string;
  policeDraft: string;
}

export interface ScamInfo {
  id: string;
  title: string;
  tags: string[];
  location: string;
  description: string;
  redFlags: string[];
  risk: 'High' | 'Medium' | 'Low';
}
