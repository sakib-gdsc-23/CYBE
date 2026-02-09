
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import { Camera, Zap, XCircle, RotateCcw, Search, Shield, AlertTriangle, CheckCircle, Info, ArrowRight, UserCheck, Loader2, Image as ImageIcon, Upload, FileSearch, Terminal, Eye, Share2, ScanText, BookOpen } from 'lucide-react';
import { AnalysisResult } from './types';
import { MODEL_FLASH } from './constants';

interface GuardianModeProps {
  ai: GoogleGenAI;
  onToast: (msg: string) => void;
  userLocation: string;
}

type GuardianTab = 'qr' | 'screenshot' | 'manual';
type GuardianState = 'idle' | 'scanning' | 'verdict' | 'context-check';

interface ScreenshotVerdict extends AnalysisResult {
  redFlags: string[];
  intent: 'Urgency' | 'Authority' | 'Financial' | 'Neutral';
  detectedText: string;
}

const THREAT_ACADEMY: Record<string, { title: string; detail: string }> = {
  'typosquatting': {
    title: 'Typosquatting Explained',
    detail: 'Hackers register domain names that are common misspellings of popular sites (e.g., "g00gle.com" or "faceboook.com"). They hope you type the address wrong and enter your credentials on their malicious clone.'
  },
  'phishing': {
    title: 'Phishing Vectors',
    detail: 'Phishing is the practice of sending fraudulent communications that appear to come from a reputable source. Malicious links usually lead to a fake login page designed to harvest your username and password.'
  },
  'impersonation': {
    title: 'Brand Impersonation',
    detail: 'Scammers use CSS, logos, and fonts stolen from official companies to build a "trust bridge." While the site looks official, the underlying domain is owned by the attacker.'
  },
  'urgency_trap': {
    title: 'The Urgency Trap',
    detail: 'A psychological tactic used in social engineering. By creating a sense of immediate crisis ("Your account will be deleted in 10 minutes"), scammers pressure you to bypass logical security checks.'
  },
  'generic': {
    title: 'Malicious Intelligence',
    detail: 'This link displays signs of obfuscated code or suspicious redirect chains. These are often used to deliver malware or hide the final destination from security scanners.'
  }
};

export const GuardianMode: React.FC<GuardianModeProps> = ({ ai, onToast, userLocation }) => {
  const [activeTab, setActiveTab] = useState<GuardianTab>('qr');
  const [state, setState] = useState<GuardianState>('idle');
  const [isCamOpen, setIsCamOpen] = useState(false);
  const [linkInput, setLinkInput] = useState('');
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | ScreenshotVerdict | null>(null);
  const [intendedRecipient, setIntendedRecipient] = useState('');
  const [contextVerdict, setContextVerdict] = useState<'match' | 'mismatch' | null>(null);
  const [isNeuralPolling, setIsNeuralPolling] = useState(false);
  const [showEdu, setShowEdu] = useState(false);
  
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const autoScanIntervalRef = useRef<number | null>(null);
  const isAnalyzingRef = useRef(false);

  useEffect(() => {
    if (activeTab === 'qr' && isCamOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      autoScanIntervalRef.current = window.setInterval(autoCaptureFrame, 1000);
    } else {
      if (autoScanIntervalRef.current) {
        clearInterval(autoScanIntervalRef.current);
        autoScanIntervalRef.current = null;
      }
    }
    return () => {
      if (autoScanIntervalRef.current) clearInterval(autoScanIntervalRef.current);
    };
  }, [isCamOpen, activeTab]);

  const toggleCamera = async () => {
    if (isCamOpen) {
      streamRef.current?.getTracks().forEach(t => t.stop());
      streamRef.current = null;
      setIsCamOpen(false);
      setIsNeuralPolling(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      streamRef.current = stream;
      setIsCamOpen(true);
      setState('idle');
      isAnalyzingRef.current = false;
    } catch {
      onToast("Vision access restricted.");
    }
  };

  const autoCaptureFrame = async () => {
    if (!videoRef.current || isAnalyzingRef.current || state === 'verdict' || state === 'context-check') return;

    try {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(videoRef.current, 0, 0);
      const base64Data = canvas.toDataURL('image/jpeg', 0.5).split(',')[1];
      
      isAnalyzingRef.current = true;
      setIsNeuralPolling(true);
      
      const response = await ai.models.generateContent({
        model: MODEL_FLASH,
        contents: {
          parts: [
            { text: `QR SCANNER MODE: Extract any HTTP URL from QR code. Return ONLY URL or 'NONE'. User at ${userLocation}.` },
            { inlineData: { data: base64Data, mimeType: "image/jpeg" } }
          ]
        }
      });
      
      const url = response.text?.trim();
      if (url && url !== 'NONE' && (url.startsWith('http') || url.startsWith('www'))) {
        onToast("Neural Link Extracted.");
        analyzeLink(url);
      } else {
        isAnalyzingRef.current = false;
        setIsNeuralPolling(false);
      }
    } catch (err) {
      isAnalyzingRef.current = false;
      setIsNeuralPolling(false);
    }
  };

  const analyzeLink = async (url: string) => {
    setState('scanning');
    setAnalysisResult(null);
    setContextVerdict(null);
    setIntendedRecipient('');
    setShowEdu(false);
    isAnalyzingRef.current = true;
    
    try {
      const response = await ai.models.generateContent({
        model: MODEL_FLASH,
        contents: `Analyze URL vibes: "${url}". User at ${userLocation}.
        Detect clone sites, sus TLDs, and scammy logic.
        Return JSON: verdict (safe/suspicious/malicious), title, analysis, advice, extractedDomain, humanCheckQuestion, threatType (one of: typosquatting, phishing, impersonation, urgency_trap, generic).`,
        config: { 
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verdict: { type: Type.STRING },
              title: { type: Type.STRING },
              analysis: { type: Type.STRING },
              advice: { type: Type.STRING },
              extractedDomain: { type: Type.STRING },
              threatType: { type: Type.STRING },
              humanCheckQuestion: { type: Type.STRING }
            },
            required: ['verdict', 'title', 'analysis', 'advice', 'extractedDomain', 'threatType', 'humanCheckQuestion']
          }
        }
      });
      const result = JSON.parse(response.text || '{}');
      setAnalysisResult(result);
      setState('verdict');
      if (isCamOpen) toggleCamera();
    } catch { 
      setState('idle'); 
      isAnalyzingRef.current = false;
      setIsNeuralPolling(false);
      onToast("VibeCheck failed."); 
    }
  };

  const analyzeScreenshot = async (base64: string) => {
    setState('scanning');
    setAnalysisResult(null);
    setShowEdu(false);
    setSelectedImage(`data:image/jpeg;base64,${base64}`);
    
    try {
      const response = await ai.models.generateContent({
        model: MODEL_FLASH,
        contents: {
          parts: [
            { text: `Analyze evidence image (SMS/Email/Popup). User at ${userLocation}.
            Identify Red Flags (fake urgency, logo mismatch). 
            Return JSON with fields: verdict, title, analysis, advice, redFlags (array), intent, detectedText, extractedDomain, threatType (one of: phishing, impersonation, urgency_trap, generic).` },
            { inlineData: { data: base64, mimeType: "image/jpeg" } }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verdict: { type: Type.STRING },
              title: { type: Type.STRING },
              analysis: { type: Type.STRING },
              advice: { type: Type.STRING },
              redFlags: { type: Type.ARRAY, items: { type: Type.STRING } },
              intent: { type: Type.STRING },
              detectedText: { type: Type.STRING },
              extractedDomain: { type: Type.STRING },
              threatType: { type: Type.STRING }
            },
            required: ['verdict', 'title', 'analysis', 'advice', 'redFlags', 'intent', 'detectedText', 'threatType']
          }
        }
      });
      const result = JSON.parse(response.text || '{}');
      setAnalysisResult(result);
      setState('verdict');
    } catch (e) {
      setState('idle');
      onToast("Forensics encountered an error.");
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = (event.target?.result as string).split(',')[1];
        analyzeScreenshot(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const checkContext = () => {
    if (!intendedRecipient.trim() || !analysisResult) return;
    const domain = (analysisResult as any).extractedDomain?.toLowerCase() || '';
    const recipientLower = intendedRecipient.toLowerCase();
    
    if (domain && (domain.includes(recipientLower) || recipientLower.includes(domain.split('.')[0]))) {
      setContextVerdict('match');
    } else {
      setContextVerdict('mismatch');
    }
  };

  const handleShare = async () => {
    if (!analysisResult) return;
    
    const shareText = `🛡️ CYBE. VibeCheck Analysis\n\nVerdict: ${analysisResult.verdict.toUpperCase()}\nTitle: ${analysisResult.title}\n\nAnalysis: ${analysisResult.analysis}\n\nAdvice: ${analysisResult.advice}\n\nLogic verified by CYBE. Neural Hub.`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: `CYBE. Intelligence Report`,
          text: shareText,
          url: window.location.href
        });
        onToast("Analysis shared.");
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          onToast("Sharing failed.");
        }
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareText);
        onToast("Analysis copied.");
      } catch (err) {
        onToast("Could not share.");
      }
    }
  };

  const eduContent = analysisResult?.threatType ? THREAT_ACADEMY[analysisResult.threatType] || THREAT_ACADEMY.generic : null;

  return (
    <div className="max-w-5xl mx-auto space-y-16 animate-in fade-in duration-700 pb-20">
      <div className="text-center space-y-8 pt-10">
        <div className="relative inline-block">
          <Eye className="w-24 h-24 text-sky-500 mx-auto animate-pulse" />
          <div className="absolute inset-0 bg-sky-500/10 rounded-full blur-[80px] animate-pulse" />
        </div>
        <div>
          <h2 className="text-7xl font-black text-white uppercase tracking-tighter italic bg-clip-text text-transparent bg-gradient-to-b from-white to-slate-500">VibeCheck</h2>
          <p className="text-slate-500 font-black uppercase text-[11px] tracking-[0.6em] mt-3 italic">Advanced Neural Interceptor • {userLocation}</p>
        </div>
      </div>

      <div className="flex justify-center p-2.5 bg-white/[0.03] backdrop-blur-3xl rounded-[3rem] border border-white/5 max-w-lg mx-auto shadow-4xl">
        {(['qr', 'screenshot', 'manual'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => {
              setActiveTab(tab);
              setState('idle');
              setAnalysisResult(null);
              setIsCamOpen(false);
              setShowEdu(false);
            }}
            className={`flex-1 py-5 px-8 rounded-[2.5rem] text-[11px] font-black uppercase tracking-[0.2em] transition-all duration-500 ${
              activeTab === tab ? 'bg-sky-600 text-white shadow-2xl scale-105' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            {tab === 'qr' ? 'QR SCAN' : tab === 'screenshot' ? 'SCREENSHOT' : 'MANUAL'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="flex flex-col space-y-10">
          {activeTab === 'qr' && (
            <div className="bg-white/[0.02] rounded-[4.5rem] border-2 border-white/5 overflow-hidden min-h-[600px] relative shadow-4xl flex flex-col transition-all group">
              <div className="p-8 bg-sky-600/90 backdrop-blur-xl border-b border-sky-500/50 flex justify-between items-center z-20">
                <span className="text-[11px] font-black uppercase text-white tracking-[0.4em] flex items-center gap-4">
                  <div className={`w-3 h-3 rounded-full ${isNeuralPolling ? 'bg-emerald-400 shadow-[0_0_15px_#34d399]' : 'bg-red-500 animate-pulse'}`} /> 
                  {isNeuralPolling ? 'NEURAL POLLING' : 'INTERCEPTOR ACTIVE'}
                </span>
                {isCamOpen && (
                  <button onClick={toggleCamera} className="bg-white/10 hover:bg-white/20 p-3 rounded-full transition-all border border-white/10">
                    <XCircle className="w-6 h-6 text-white" />
                  </button>
                )}
              </div>
              <div className="flex-1 bg-black flex items-center justify-center relative">
                {isCamOpen ? (
                  <div className="relative w-full h-full overflow-hidden">
                    <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover opacity-90 transition-opacity duration-1000" />
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-80 h-80 border-2 border-sky-500/20 rounded-[3.5rem] relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-16 h-16 border-t-4 border-l-4 border-sky-500 rounded-tl-[2rem]" />
                        <div className="absolute top-0 right-0 w-16 h-16 border-t-4 border-r-4 border-sky-500 rounded-tr-[2rem]" />
                        <div className="absolute bottom-0 left-0 w-16 h-16 border-b-4 border-l-4 border-sky-500 rounded-bl-[2rem]" />
                        <div className="absolute bottom-0 right-0 w-16 h-16 border-b-4 border-r-4 border-sky-500 rounded-br-[2rem]" />
                        <div className="absolute inset-x-0 h-1 bg-sky-500 shadow-[0_0_50px_rgba(59,130,246,1)] animate-radar-sweep-focus" />
                        <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#38bdf8_1px,transparent_1px),linear-gradient(to_bottom,#38bdf8_1px,transparent_1px)] bg-[size:20px_20px]" />
                      </div>
                    </div>
                    {isNeuralPolling && (
                      <div className="absolute bottom-12 left-1/2 -translate-x-1/2 bg-black/80 backdrop-blur-2xl px-10 py-5 rounded-full border border-sky-500/30 flex items-center gap-5 animate-in fade-in slide-in-from-bottom-4 shadow-3xl">
                        <Loader2 className="w-5 h-5 text-sky-500 animate-spin" />
                        <span className="text-[10px] font-black uppercase text-sky-400 tracking-[0.5em]">Neural Link Extracted</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center p-20 space-y-10">
                    <div className="w-32 h-32 rounded-[3.5rem] bg-sky-950/10 flex items-center justify-center mx-auto mb-10 border-2 border-sky-500/10 shadow-inner group cursor-pointer transition-all hover:border-sky-500/30 hover:bg-sky-500/5" onClick={toggleCamera}>
                      <Camera className="w-14 h-14 text-sky-500 transition-transform duration-700 group-hover:scale-110" />
                    </div>
                    <div className="space-y-6">
                       <h4 className="text-white font-black uppercase tracking-tight text-2xl italic">Initialize Vision</h4>
                       <p className="text-[11px] text-slate-500 font-bold uppercase tracking-[0.3em] leading-relaxed italic">Immediate neural extraction & vibe analysis for QR vectors.</p>
                    </div>
                    <button onClick={toggleCamera} className="bg-white text-black px-16 py-8 rounded-full font-black uppercase text-xs tracking-[0.4em] shadow-4xl transition-all active:scale-95 hover:bg-sky-50">Enable Defense Eyes</button>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'screenshot' && (
            <div className="bg-white/[0.02] rounded-[4.5rem] border-2 border-white/5 p-16 min-h-[600px] shadow-4xl flex flex-col transition-all group">
              <div className="flex items-center justify-between mb-12">
                <h3 className="text-[11px] font-black text-sky-500 uppercase tracking-[0.5em] flex items-center gap-5">
                  <ScanText className="w-7 h-7" /> Forensic Laboratory
                </h3>
              </div>
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 border-2 border-dashed border-white/5 rounded-[4rem] hover:border-sky-500/40 hover:bg-sky-500/5 transition-all duration-700 cursor-pointer flex flex-col items-center justify-center p-16 text-center space-y-10 group relative overflow-hidden shadow-inner"
              >
                {selectedImage ? (
                  <div className="relative group/img">
                    <img src={selectedImage} className={`max-h-80 rounded-[3rem] shadow-4xl transition-all duration-700 ${state === 'scanning' ? 'opacity-40 grayscale blur-md' : 'opacity-100 group-hover/img:scale-[1.03]'}`} alt="Evidence" />
                    {state === 'scanning' && <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="w-16 h-16 text-sky-500 animate-spin" /></div>}
                  </div>
                ) : (
                  <>
                    <div className="w-28 h-28 rounded-[3rem] bg-slate-900 border border-white/5 group-hover:scale-110 group-hover:bg-slate-800 transition-all duration-700 shadow-2xl flex items-center justify-center">
                      <Upload className="w-12 h-12 text-slate-500 group-hover:text-sky-500 transition-colors" />
                    </div>
                    <div className="space-y-4">
                      <h4 className="text-white font-black uppercase tracking-tight text-2xl italic">Forensic Upload</h4>
                      <p className="text-[11px] text-slate-500 font-bold uppercase tracking-[0.2em] leading-relaxed italic">SMS, DMs, or suspicious pop-ups. <br/>Neural forensic protocols ready.</p>
                    </div>
                  </>
                )}
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
              </div>
            </div>
          )}

          {activeTab === 'manual' && (
            <div className="bg-white/[0.02] rounded-[4.5rem] border-2 border-white/5 p-16 shadow-4xl transition-all">
              <h3 className="text-[11px] font-black text-sky-500 uppercase tracking-[0.5em] mb-12 flex items-center gap-5">
                <Search className="w-7 h-7" /> Neural Query Hub
              </h3>
              <div className="space-y-10">
                <div className="relative">
                   <input 
                    type="text" 
                    value={linkInput} 
                    onChange={e => setLinkInput(e.target.value)}
                    placeholder="Paste suspicious link here..."
                    className="w-full bg-black/40 border-2 border-white/5 rounded-[2.5rem] px-10 py-8 text-lg font-bold focus:border-sky-500 outline-none transition-all placeholder:text-slate-800 text-white shadow-inner pr-24"
                  />
                  {linkInput && (
                    <button onClick={() => setLinkInput('')} className="absolute right-8 top-1/2 -translate-y-1/2 text-slate-600 hover:text-white p-2"><XCircle className="w-7 h-7" /></button>
                  )}
                </div>
                <button 
                  onClick={() => analyzeLink(linkInput)} 
                  disabled={!linkInput || state === 'scanning'}
                  className="w-full bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-600 py-8 rounded-[3rem] font-black uppercase text-xs tracking-[0.5em] shadow-4xl transition-all duration-500 flex items-center justify-center gap-6 group"
                >
                  {state === 'scanning' ? <Loader2 className="w-6 h-6 animate-spin" /> : <>Run Deep Vibe Scan <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" /></>}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Results Pane */}
        <div className="flex flex-col space-y-10 min-h-[600px]">
          {(state === 'idle' || state === 'scanning') && !analysisResult && (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-20 bg-white/[0.01] border-2 border-dashed border-white/5 rounded-[4.5rem] shadow-inner relative overflow-hidden group">
              <div className={`absolute inset-0 bg-sky-500/[0.02] opacity-0 transition-opacity duration-1000 ${state === 'scanning' ? 'opacity-100' : ''}`} />
              <Terminal className={`w-20 h-20 mb-10 transition-all duration-1000 ${state === 'scanning' ? 'text-sky-500 scale-125 animate-pulse' : 'text-slate-900'}`} />
              <div className="space-y-6 relative z-10">
                <p className="text-[11px] font-black uppercase text-slate-600 tracking-[0.8em] leading-loose italic">
                  {state === 'scanning' ? 'NEURAL DECODER ACTIVE' : 'WAITING FOR DATA PACKET'}
                </p>
                {state === 'scanning' && (
                  <div className="flex items-center justify-center gap-2">
                    {[1,2,3,4].map(i => <div key={i} className="w-2 h-2 bg-sky-500 rounded-full animate-bounce shadow-[0_0_10px_#38bdf8]" style={{ animationDelay: `${i*0.25}s` }} />)}
                  </div>
                )}
              </div>
            </div>
          )}

          {analysisResult && (
            <div className={`rounded-[4.5rem] border-2 p-16 shadow-4xl animate-in slide-in-from-right-16 duration-700 overflow-hidden relative ${
              analysisResult.verdict === 'safe' ? 'bg-emerald-600/5 border-emerald-500/20' : 
              analysisResult.verdict === 'suspicious' ? 'bg-yellow-600/5 border-yellow-500/20' : 
              'bg-red-600/5 border-red-500/20'
            }`}>
              <div className="flex items-center justify-between mb-16">
                <div className="flex items-center gap-8">
                  <div className={`p-8 rounded-[3rem] shadow-3xl ${
                    analysisResult.verdict === 'safe' ? 'bg-emerald-500' : 
                    analysisResult.verdict === 'suspicious' ? 'bg-yellow-500 text-black' : 
                    'bg-red-500'
                  }`}>
                    {analysisResult.verdict === 'safe' ? <CheckCircle className="w-12 h-12 text-white" /> : 
                     analysisResult.verdict === 'suspicious' ? <AlertTriangle className="w-12 h-12" /> : 
                     <XCircle className="w-12 h-12 text-white" />}
                  </div>
                  <div>
                    <h4 className="text-4xl font-black uppercase tracking-tighter text-white italic leading-[1.1]">{analysisResult.title}</h4>
                    <div className="flex items-center gap-4 mt-3">
                      <span className={`text-[10px] font-black uppercase tracking-[0.3em] px-5 py-2 rounded-full border ${
                        analysisResult.verdict === 'safe' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 
                        analysisResult.verdict === 'suspicious' ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400' : 
                        'bg-red-500/10 border-red-500/20 text-red-400'
                      }`}>ANALYSIS: {analysisResult.verdict.toUpperCase()}</span>
                    </div>
                  </div>
                </div>
                
                <button 
                  onClick={handleShare}
                  className="group relative p-5 bg-white/5 hover:bg-white/10 rounded-3xl border border-white/10 transition-all duration-500 text-slate-400 hover:text-white"
                  title="Share Analysis"
                >
                  <Share2 className="w-8 h-8 transition-transform duration-700 group-hover:scale-110" />
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-sky-500 rounded-full animate-ping" />
                </button>
              </div>

              <div className="space-y-8 mb-12">
                <div className="bg-black/40 p-12 rounded-[3.5rem] border border-white/5 shadow-2xl backdrop-blur-3xl">
                  <p className="text-[11px] font-black uppercase text-slate-600 mb-6 flex items-center gap-4">
                    <Terminal className="w-5 h-5" /> DECODED LOGIC
                  </p>
                  <p className="text-md text-slate-300 leading-relaxed font-medium italic">"{analysisResult.analysis}"</p>
                </div>

                <div className={`p-8 rounded-[3rem] border shadow-2xl ${
                   analysisResult.verdict === 'safe' ? 'bg-emerald-500/5 border-emerald-500/10 text-emerald-400' :
                   'bg-sky-600/5 border-sky-500/10 text-sky-400'
                }`}>
                  <p className="text-[11px] font-black uppercase mb-5 flex items-center gap-3">
                    <Shield className="w-5 h-5" /> DEFENSE DIRECTIVE
                  </p>
                  <p className="text-sm font-bold text-white uppercase tracking-wider leading-relaxed italic">{analysisResult.advice}</p>
                </div>
              </div>

              {/* Learn More Educational Section */}
              {analysisResult.verdict !== 'safe' && eduContent && (
                <div className="mb-12">
                   {!showEdu ? (
                      <button 
                        onClick={() => setShowEdu(true)}
                        className="flex items-center gap-3 text-[11px] font-black uppercase tracking-[0.4em] text-sky-500 hover:text-sky-400 transition-colors p-4 group"
                      >
                        <BookOpen className="w-5 h-5 group-hover:scale-110 transition-transform" />
                        Learn more about this threat
                      </button>
                   ) : (
                      <div className="bg-sky-950/20 border border-sky-500/20 rounded-[3rem] p-10 space-y-4 animate-in slide-in-from-top-4 duration-500 relative">
                        <button onClick={() => setShowEdu(false)} className="absolute top-6 right-8 text-slate-600 hover:text-white transition-colors">
                           <XCircle className="w-5 h-5" />
                        </button>
                        <h5 className="text-[12px] font-black uppercase tracking-widest text-sky-400 flex items-center gap-3 italic">
                           <Info className="w-4 h-4" /> {eduContent.title}
                        </h5>
                        <p className="text-xs text-slate-400 leading-relaxed italic">{eduContent.detail}</p>
                      </div>
                   )}
                </div>
              )}

              {analysisResult.verdict !== 'malicious' && (
                <div className="pt-16 border-t border-white/5 space-y-8">
                  <h5 className="text-[11px] font-black text-sky-500 uppercase tracking-[0.6em] flex items-center gap-4">
                    <UserCheck className="w-6 h-6" /> IDENTITY VERIFICATION
                  </h5>
                  <div className="flex gap-6">
                    <input 
                      type="text"
                      value={intendedRecipient}
                      onChange={e => setIntendedRecipient(e.target.value)}
                      placeholder="Who sent this message?"
                      className="flex-1 bg-black/40 border-2 border-white/5 rounded-[2.5rem] px-10 py-7 text-md text-white focus:border-sky-500 outline-none transition-all placeholder:text-slate-800"
                    />
                    <button onClick={checkContext} className="bg-sky-600 hover:bg-sky-500 px-10 rounded-[2.5rem] transition-all shadow-3xl shadow-sky-600/20 active:scale-95 border border-sky-400/20">
                      <ArrowRight className="w-8 h-8 text-white" />
                    </button>
                  </div>
                </div>
              )}

              {contextVerdict && (
                <div className={`mt-10 p-12 rounded-[3.5rem] border-2 animate-in zoom-in duration-500 shadow-4xl ${
                  contextVerdict === 'match' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-600 text-white'
                }`}>
                  <h5 className="text-xl font-black uppercase tracking-tighter mb-4 italic flex items-center gap-4">
                    {contextVerdict === 'match' ? <CheckCircle className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6 animate-bounce" />}
                    {contextVerdict === 'match' ? 'ENTITY VALIDATED' : 'SOPHISTICATED CLONE ALERT'}
                  </h5>
                  <p className="text-[12px] font-bold uppercase tracking-widest opacity-90 leading-relaxed italic">
                    {contextVerdict === 'match' 
                      ? `Neural markers align with expected entity. Standard caution remains.` 
                      : `ABORT SESSION. High-confidence impersonation clone detected. They are spoofing ${intendedRecipient}.`
                    }
                  </p>
                </div>
              )}
              
              <button 
                onClick={() => { setAnalysisResult(null); setContextVerdict(null); setState('idle'); isAnalyzingRef.current = false; setIsNeuralPolling(false); setSelectedImage(null); setShowEdu(false); }} 
                className="mt-16 w-full py-8 border-2 border-white/5 rounded-[3rem] text-[11px] font-black uppercase tracking-[0.6em] text-slate-600 hover:text-white hover:border-white/10 transition-all flex items-center justify-center gap-5 group"
              >
                <RotateCcw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-1000" /> RE-INITIALIZE INTERCEPTOR
              </button>
            </div>
          )}
        </div>
      </div>
      <style>{`
        @keyframes radar-sweep-focus { 0% { top: 0%; opacity: 0; } 10% { opacity: 1; } 90% { opacity: 1; } 100% { top: 100%; opacity: 0; } }
        .animate-radar-sweep-focus { animation: radar-sweep-focus 1.5s ease-in-out infinite; }
      `}</style>
    </div>
  );
};
