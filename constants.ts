
import { ScamInfo } from './types';

export const MODEL_LIVE = 'gemini-2.5-flash-native-audio-preview-12-2025';
export const MODEL_FLASH = 'gemini-3-flash-preview'; 
export const SAMPLE_RATE = 16000;
export const OUTPUT_SAMPLE_RATE = 24000;

export const JURISDICTIONS = {
  "India": { code: "IN", number: "1930", label: "National Cyber Crime" },
  "Egypt": { code: "EG", number: "108", label: "Cybercrime Unit" },
  "USA": { code: "US", number: "911", label: "Emergency (IC3.gov)" },
  "Bangladesh": { code: "BD", number: "999", label: "Police Cyber Center" },
  "Other": { code: "XX", number: "", label: "Local Authorities" }
};

export const SCAM_DATABASE: ScamInfo[] = [
  {
    id: 's1',
    title: "The 'Digital Arrest' Scam",
    tags: ["High Risk", "Video Call"],
    location: "India",
    description: "Fraudsters pose as law enforcement officers (CBI, Customs, or Police) and place a victim under 'digital arrest' via Skype/WhatsApp.",
    redFlags: ["Pressure to stay on camera for hours", "Request for 'clearance fee'"],
    risk: 'High'
  },
  {
    id: 's2',
    title: "Electricity Bill Fraud",
    tags: ["SMS", "Urgent"],
    location: "Egypt",
    description: "Victims receive messages claiming their power will be cut in 2 hours due to an unpaid bill.",
    redFlags: ["Short deadlines", "Non-official domains"],
    risk: 'Medium'
  },
  {
    id: 's3',
    title: "Parking Meter 'Quishing'",
    tags: ["QR Code", "Physical"],
    location: "US",
    description: "Malicious QR stickers are placed over official parking meters leading to fake payment sites.",
    redFlags: ["Stickers over machines", "Third-party payment URLs"],
    risk: 'High'
  }
];
