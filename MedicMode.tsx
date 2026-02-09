
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';
import { Mic, MicOff, Play, RotateCcw, Shield, LifeBuoy, CreditCard, Lock, ShieldCheck, Download, CheckCircle, Phone, MapPin, Waves, Send, XCircle, ShieldAlert, MessageSquare, HelpCircle, UserPlus, Zap, Volume2, HeartPulse, Activity } from 'lucide-react';
import { TriageData, IncidentPacket } from './types';
import { MODEL_LIVE, SAMPLE_RATE, OUTPUT_SAMPLE_RATE, JURISDICTIONS } from './constants';
import { createBlob, decode, decodeAudioData } from './utils';

interface MedicModeProps {
  ai: GoogleGenAI;
  onToast: (msg: string) => void;
  onReportSave: (p: IncidentPacket) => void;
  userLocation: string;
}

const QUICK_REPLIES = [
  { label: "Breathe, I'm with you", icon: CheckCircle, color: "text-emerald-400" },
  { label: "Alert: This is sus", icon: ShieldAlert, color: "text-red-400" },
  { label: "The Play?", icon: Zap, color: "text-yellow-400" },
  { label: "They are pressuring", icon: ShieldAlert, color: "text-orange-500" },
  { label: "Neural Lockdown", icon: Lock, color: "text-sky-400" },
  { label: "Human Verification", icon: HelpCircle, color: "text-sky-300" },
  { label: "Assets Isolated", icon: ShieldCheck, color: "text-teal-400" },
  { label: "Contact Authorities", icon: Phone, color: "text-rose-400" },
];

const VoiceVisualizer: React.FC<{ status: 'idle' | 'connecting' | 'listening' | 'speaking' }> = ({ status }) => {
  return (
    <div className="relative w-64 h-64 flex items-center justify-center">
      {/* Outer Glow Orbs */}
      <div className={`absolute inset-0 rounded-full border-2 border-red-500/10 transition-all duration-1000 ${status === 'speaking' ? 'scale-150 opacity-0' : 'scale-100 opacity-100'}`} />
      <div className={`absolute inset-8 rounded-full border border-red-400/20 animate-[spin_20s_linear_infinite] ${status === 'connecting' ? 'border-dashed' : 'border-solid'}`} />
      
      {status === 'connecting' ? (
        <RotateCcw className="w-12 h-12 text-red-500 animate-spin" />
      ) : (
        <div className="relative w-40 h-40 flex items-center justify-center">
          {/* Main Neural Core */}
          <div className={`absolute inset-0 rounded-full transition-all duration-1000 blur-3xl ${
            status === 'speaking' ? 'bg-red-500/30 scale-150' : 
            status === 'listening' ? 'bg-rose-500/20 scale-125' : 
            'bg-slate-800/20 scale-100'
          }`} />
          
          <div className={`relative w-32 h-32 rounded-full border-2 transition-all duration-700 flex items-center justify-center overflow-hidden shadow-4xl ${
            status === 'speaking' ? 'border-red-500 bg-red-950/40 shadow-[0_0_80px_rgba(239,68,68,0.4)]' : 
            status === 'listening' ? 'border-rose-600 bg-rose-950/40 shadow-[0_0_60px_rgba(225,29,72,0.2)]' : 
            'border-slate-800 bg-slate-900/90'
          }`}>
             <div className="flex items-center gap-2">
               {[1, 2, 3, 4, 5, 6].map((i) => (
                 <div 
                   key={i} 
                   className={`w-2 rounded-full transition-all duration-500 ${
                     status === 'speaking' ? 'bg-red-400 shadow-[0_0_15px_rgba(239,68,68,0.8)]' : 
                     status === 'listening' ? 'bg-rose-500 shadow-[0_0_10px_rgba(225,29,72,0.5)]' : 
                     'bg-slate-800 h-3'
                   }`}
                   style={{ 
                     height: status === 'speaking' ? `${30 + Math.random() * 70}%` : 
                             status === 'listening' ? `${15 + Math.random() * 40}%` : '10px',
                     animationDelay: `${i * 0.1}s` 
                   }}
                 />
               ))}
             </div>
          </div>
          {status === 'speaking' && (
            <div className="absolute inset-0 rounded-full border border-red-500/50 animate-[ping_3s_linear_infinite]" />
          )}
        </div>
      )}
    </div>
  );
};

export const MedicMode: React.FC<MedicModeProps> = ({ ai, onToast, onReportSave, userLocation }) => {
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [triageStep, setTriageStep] = useState(0);
  const [history, setHistory] = useState<{ role: 'user' | 'ai'; text: string }[]>([]);
  const [triageData, setTriageData] = useState<TriageData>({});
  const [emergencyContact, setEmergencyContact] = useState('');
  
  const [inputTranscription, setInputTranscription] = useState('');
  const [outputTranscription, setOutputTranscription] = useState('');

  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const outCtxRef = useRef<AudioContext | null>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef(0);
  const speakingTimeoutRef = useRef<number | null>(null);

  const stopSession = useCallback(async () => {
    setIsActive(false); 
    setIsConnecting(false);
    setIsAiSpeaking(false);
    if (sessionPromiseRef.current) {
      const session = await sessionPromiseRef.current;
      session.close();
      sessionPromiseRef.current = null;
    }
    streamRef.current?.getTracks().forEach(t => t.stop());
    audioCtxRef.current?.close(); 
    outCtxRef.current?.close();
    sourcesRef.current.forEach(s => { try { s.stop(); } catch(e) {} }); 
    sourcesRef.current.clear();
    nextStartTimeRef.current = 0;
  }, []);

  const sendQuickReply = (text: string) => {
    if (!isActive) return;
    setHistory(prev => [...prev, { role: 'user', text }]);
    sessionPromiseRef.current?.then(session => {
      session.sendRealtimeInput({ parts: [{ text }] });
    });
  };

  const startSession = async () => {
    setIsConnecting(true);
    setHistory([]);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const inCtx = new AudioContext({ sampleRate: SAMPLE_RATE });
      const outCtx = new AudioContext({ sampleRate: OUTPUT_SAMPLE_RATE });
      audioCtxRef.current = inCtx; outCtxRef.current = outCtx;

      const jurisdictionInfo = JSON.stringify(JURISDICTIONS);

      const sessionPromise = ai.live.connect({
        model: MODEL_LIVE,
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
          },
          systemInstruction: `You are CYBE. PanicRoom, a professional Cybersecurity Crisis Negotiator. You were developed by Sakib. You are now helping people understanding cyber crime and getting out of panic situations.

          HUMAN-CENTRIC MISSION:
          - Your tone is calm, authoritative, and protective. 
          - Start by checking their state: "I'm CYBE., your AI Cyber Assistant built by Sakib. Breathe. Are you safe?"
          - Ask about what happened, how and when what user saw, clicked or any kind of cyber attack or fraud. also are they are doubting someone or are they feel any insecurity about there digital life.
          - you will be there helper and will help them to figure out the situation and step by step guide to not to be panic and solve the issue properly. 
          - You must be PERSISTENT. Ask at least 3 investigative questions to assess the damage.
          - Use the Emergency Contact: ${emergencyContact || "Not provided"} if applicable in your advice.
          - Once the threat is neutralized or the session is concluding, you MUST generate a summary in the following EXACT format:

          📝 Incident Report Ready
          - Time of Incident: [Time]
          - Vector: [QR / SMS / Call]
          - Loss Type: [Money/Data]
          - Emergency Contact: ${emergencyContact || "Not provided"}
          - Action Taken: [Frozen Card / Reset Password]
          - Draft Message for Police: "I am reporting unauthorized access via [Vector]. I have frozen my accounts. Please investigate transaction ID..."

          Report generated by CYBE. This assistant helped the user take proper recovery steps.

          CONTEXT: User is in ${userLocation}. Emergency Hubs: ${jurisdictionInfo}.`,
        },
        callbacks: {
          onopen: () => {
            setIsActive(true); 
            setIsConnecting(false);
            const source = inCtx.createMediaStreamSource(stream);
            const processor = inCtx.createScriptProcessor(4096, 1, 1);
            processor.onaudioprocess = (e) => {
              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: createBlob(e.inputBuffer.getChannelData(0)) });
              });
            };
            source.connect(processor); processor.connect(inCtx.destination);
          },
          onmessage: async (m) => {
            const audioData = m.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData && outCtxRef.current) {
              setIsAiSpeaking(true);
              if (speakingTimeoutRef.current) window.clearTimeout(speakingTimeoutRef.current);
              
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outCtxRef.current.currentTime);
              const buffer = await decodeAudioData(decode(audioData), outCtxRef.current, OUTPUT_SAMPLE_RATE, 1);
              const source = outCtxRef.current.createBufferSource();
              source.buffer = buffer; source.connect(outCtxRef.current.destination);
              source.addEventListener('ended', () => {
                sourcesRef.current.delete(source);
                if (sourcesRef.current.size === 0) {
                  speakingTimeoutRef.current = window.setTimeout(() => setIsAiSpeaking(false), 500);
                }
              });
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
            }

            if (m.serverContent?.inputTranscription) {
              setInputTranscription(prev => prev + m.serverContent!.inputTranscription!.text);
            }
            if (m.serverContent?.outputTranscription) {
              setOutputTranscription(prev => prev + m.serverContent!.outputTranscription!.text);
            }

            if (m.serverContent?.turnComplete) {
              setHistory(prev => [
                ...prev, 
                { role: 'user', text: inputTranscription || 'Acknowledged' },
                { role: 'ai', text: outputTranscription }
              ]);
              if (outputTranscription.includes('📝 Incident Report Ready')) {
                 finalizeReport(outputTranscription);
              }
              setInputTranscription('');
              setOutputTranscription('');
            }

            if (m.serverContent?.interrupted) {
              for (const s of sourcesRef.current) { try { s.stop(); } catch(e) {} }
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
              setIsAiSpeaking(false);
            }
          },
          onclose: () => stopSession(),
          onerror: () => stopSession()
        }
      });
      sessionPromiseRef.current = sessionPromise;
    } catch { setIsConnecting(false); onToast("Secure audio link failed."); }
  };

  const handleTriage = (type: string) => {
    setTriageData(prev => ({ ...prev, incidentType: type }));
    setTriageStep(1);
    sessionPromiseRef.current?.then(s => s.sendRealtimeInput({ parts: [{ text: `I selected ${type}` }] }));
  };

  const finalizeReport = (fullText: string) => {
    const packet: IncidentPacket = {
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toLocaleString(),
      type: triageData.incidentType || 'Detected Crisis',
      platform: 'CYBE. PanicRoom Response',
      report: fullText,
      policeDraft: `Neural summary by CYBE. assistant. Primary Emergency Node: ${emergencyContact || "None"}.`
    };
    onReportSave(packet);
    setTriageStep(3);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 animate-in fade-in duration-700 pb-20">
      <div className="lg:col-span-8 flex flex-col gap-10">
        <div className="bg-white/[0.02] rounded-[4.5rem] border-2 border-red-500/20 flex flex-col min-h-[650px] overflow-hidden shadow-4xl relative">
          <div className="p-8 bg-red-950/60 backdrop-blur-2xl border-b border-red-900/40 flex justify-between items-center z-10">
            <span className="text-[11px] font-black text-red-500 uppercase tracking-[0.5em] flex items-center gap-4">
              <div className={`w-3 h-3 rounded-full ${isActive ? 'bg-red-500 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.8)]' : 'bg-slate-800'}`} /> 
              {isActive ? 'PanicRoom: SECURE LIVE' : 'Neural Uplink: STANDBY'}
            </span>
            <div className="flex items-center gap-6">
              {isActive && (
                <div className="flex items-center gap-3 px-5 py-2 rounded-full bg-red-500/10 border border-red-500/20 shadow-inner">
                   <HeartPulse className="w-4 h-4 text-red-400 animate-pulse" />
                   <span className="text-[10px] font-black text-red-400 uppercase tracking-widest italic">NEURAL DEFENSE</span>
                </div>
              )}
              {isActive && <button onClick={stopSession} className="bg-red-500 hover:bg-red-600 text-white px-8 py-3 rounded-full text-[10px] font-black uppercase tracking-widest transition-all shadow-3xl">End Defense Session</button>}
            </div>
          </div>
          
          <div className="flex-1 p-12 flex flex-col relative z-10 overflow-hidden">
            {!isActive && !isConnecting ? (
              <div className="m-auto text-center space-y-12 animate-in zoom-in duration-700">
                <VoiceVisualizer status="idle" />
                <div className="space-y-6">
                  <h3 className="text-5xl font-black uppercase tracking-tighter italic">Emergency Recovery</h3>
                  <p className="text-sm text-slate-500 max-w-sm mx-auto font-bold uppercase tracking-widest italic leading-relaxed">CYBE. Logic is prepared to navigate your digital crisis. Talk to me—I'm here to protect.</p>
                </div>
                <button onClick={startSession} className="bg-red-600 hover:bg-red-500 text-white px-16 py-8 rounded-full font-black uppercase text-xs tracking-[0.4em] shadow-4xl flex items-center gap-4 transition-all active:scale-95 mx-auto">
                  <Mic className="w-6 h-6" /> Start Defense Call
                </button>
              </div>
            ) : isConnecting ? (
              <div className="m-auto flex flex-col items-center gap-10 animate-in fade-in">
                <VoiceVisualizer status="connecting" />
                <p className="text-[11px] font-black uppercase tracking-[0.8em] text-red-500 animate-pulse">Establishing Secure Neural Uplink...</p>
              </div>
            ) : (
              <div className="h-full flex flex-col">
                <div className="flex items-center justify-between mb-12 px-4">
                   <VoiceVisualizer status={isAiSpeaking ? 'speaking' : 'listening'} />
                   <div className="flex flex-col items-end gap-5">
                      <div className={`flex items-center gap-4 px-6 py-3 rounded-3xl border shadow-2xl ${isAiSpeaking ? 'bg-red-500/10 border-red-500/30' : 'bg-slate-500/5 border-slate-500/20'}`}>
                         {isAiSpeaking ? <Activity className="w-5 h-5 text-red-400" /> : <Mic className="w-5 h-5 text-slate-500" />}
                         <span className={`text-[11px] font-black uppercase tracking-[0.3em] ${isAiSpeaking ? 'text-red-400' : 'text-slate-500'}`}>
                           {isAiSpeaking ? 'AI ANALYZING' : 'LISTENING...'}
                         </span>
                      </div>
                      <p className="text-[9px] text-slate-600 font-black uppercase tracking-[0.5em] italic">Zero Trust Encryption Protocol</p>
                   </div>
                </div>

                <div className="flex-1 overflow-y-auto space-y-10 p-6 scrollbar-thin scroll-smooth">
                  {history.map((chat, idx) => (
                    <div key={idx} className={`flex ${chat.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-4`}>
                      <div className={`max-w-[85%] p-8 rounded-[3.5rem] text-sm leading-relaxed font-medium shadow-3xl italic ${chat.role === 'user' ? 'bg-slate-800 text-white border border-white/5' : 'bg-red-950/20 border border-red-500/10 text-red-100'}`}>
                        {chat.text}
                      </div>
                    </div>
                  ))}
                  
                  {isAiSpeaking && outputTranscription && (
                    <div className="flex justify-start animate-in fade-in">
                      <div className="bg-red-500/10 border border-red-500/10 p-5 rounded-[2.5rem] text-[10px] font-black uppercase text-red-400 tracking-[0.3em] italic flex items-center gap-4 shadow-2xl">
                         <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" /> Neural Synthesis Active...
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Interaction Hub */}
        <div className="bg-white/[0.02] rounded-[4.5rem] border-2 border-white/5 p-12 shadow-4xl group">
           <div className="flex items-center gap-5 mb-10">
             <MessageSquare className="w-6 h-6 text-red-500" />
             <h4 className="text-[11px] font-black uppercase text-slate-600 tracking-[0.6em] italic">Crisis Response Presets</h4>
           </div>
           
           <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
              {QUICK_REPLIES.map((reply, i) => (
                <button 
                  key={i} 
                  disabled={!isActive}
                  onClick={() => sendQuickReply(reply.label)}
                  className="flex flex-col items-center justify-center p-10 rounded-[3.5rem] border-2 border-white/5 bg-black/20 hover:border-red-500/40 hover:bg-red-500/5 transition-all duration-700 group active:scale-95 disabled:opacity-20 disabled:cursor-not-allowed shadow-inner"
                >
                  <reply.icon className={`w-10 h-10 mb-5 transition-transform duration-700 group-hover:scale-110 ${reply.color}`} />
                  <span className="text-[11px] font-black uppercase text-center leading-tight tracking-widest text-slate-500 group-hover:text-white italic">{reply.label}</span>
                </button>
              ))}
           </div>
        </div>
      </div>
      
      <div className="lg:col-span-4 space-y-10">
        {/* Emergency Contact Hub */}
        <div className="bg-white/[0.02] rounded-[4.5rem] p-12 border-2 border-white/5 shadow-4xl transition-all hover:bg-white/[0.03]">
           <h4 className="text-[11px] font-black text-sky-500 uppercase tracking-[0.6em] mb-8 flex items-center gap-5 italic"><Phone className="w-6 h-6" /> Emergency Node</h4>
           <div className="space-y-6">
              <input 
                type="tel"
                value={emergencyContact}
                onChange={e => setEmergencyContact(e.target.value)}
                placeholder="Guardian Phone #"
                className="w-full bg-black/40 border-2 border-white/5 rounded-[2.5rem] px-8 py-6 text-sm font-bold text-white focus:border-red-500 outline-none transition-all placeholder:text-slate-800 shadow-inner italic"
              />
              <p className="text-[10px] text-slate-600 font-black uppercase tracking-[0.3em] leading-relaxed italic">Include a trusted contact for neural incident reporting.</p>
           </div>
        </div>

        {isActive && triageStep === 0 && (
          <div className="bg-white/[0.02] rounded-[4.5rem] p-12 border-2 border-white/5 shadow-4xl animate-in slide-in-from-right-12 duration-700">
            <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.6em] mb-10 flex items-center gap-5 italic"><Waves className="w-6 h-6" /> Crisis Vector</h3>
            <div className="space-y-6">
              {[
                { label: 'Financial Breach', icon: CreditCard, type: 'Money' },
                { label: 'Identity Theft', icon: Lock, type: 'Data' }
              ].map((btn, i) => (
                <button key={i} onClick={() => handleTriage(btn.type)} className="w-full p-8 rounded-[3rem] bg-slate-900 flex items-center gap-6 hover:border-red-500/50 border-2 border-white/5 transition-all group shadow-2xl">
                  <div className="p-5 bg-red-500/10 rounded-2xl group-hover:bg-red-500 group-hover:text-white transition-all shadow-xl">
                    <btn.icon className="w-7 h-7 text-red-500 group-hover:text-white" />
                  </div>
                  <span className="font-black text-sm uppercase tracking-tight italic">{btn.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {triageStep === 3 && (
          <div className="bg-emerald-600/5 rounded-[4.5rem] p-16 border-2 border-emerald-500/20 text-center shadow-4xl animate-in zoom-in duration-700">
            <CheckCircle className="w-24 h-24 text-emerald-500 mx-auto mb-10 drop-shadow-[0_0_20px_rgba(16,185,129,0.3)]" />
            <h4 className="font-black uppercase tracking-tighter text-4xl mb-6 text-white italic leading-none">Incident Logged.</h4>
            <p className="text-[11px] text-slate-500 font-bold uppercase mb-12 leading-relaxed tracking-widest italic">Formal neural report generated. Logic finalized by CYBE. protocol.</p>
            <button onClick={() => onToast("Analysis Encrypted.")} className="w-full bg-white text-black py-8 rounded-[3rem] flex items-center justify-center gap-4 text-[11px] font-black uppercase tracking-[0.4em] hover:bg-sky-50 transition-all shadow-4xl active:scale-95">
              <Download className="w-6 h-6" /> Export Intel
            </button>
          </div>
        )}

        <div className="bg-white/[0.02] rounded-[4.5rem] p-12 border-2 border-white/5 shadow-4xl">
           <h4 className="text-[11px] font-black text-slate-600 uppercase tracking-[0.6em] mb-8 flex items-center gap-5 italic"><Shield className="w-6 h-6" /> Protocol Mission</h4>
           <div className="p-8 bg-black/40 rounded-[3rem] border border-white/5 shadow-inner">
              <p className="text-xs text-slate-400 leading-relaxed italic font-medium">"Developed by Nazmus Sakib. We architected CYBE. to ensure you navigate digital threats with precision and zero panic."</p>
           </div>
        </div>
      </div>
    </div>
  );
};
