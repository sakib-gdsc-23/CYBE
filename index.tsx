
import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI } from '@google/genai';
import { 
  Shield, Home, Library, Settings, ChevronRight, ShieldCheck, LifeBuoy, 
  ArrowRight, ShieldAlert, FileText, Info, MapPin, Zap, Lock, 
  Terminal, Eye, UserX, AlertCircle, BookOpen, Fingerprint, Crosshair, Loader2,
  Cpu, Activity, Globe, MousePointer2, Sparkles, Ghost, Flame, Coffee, Heart
} from 'lucide-react';

import { AppMode, IncidentPacket } from './types';
import { SCAM_DATABASE, JURISDICTIONS } from './constants';
import { GuardianMode } from './GuardianMode';
import { MedicMode } from './MedicMode';

const THE_SPILL_TOPICS = [
  {
    id: 'soc-eng',
    title: 'Social Engineering',
    icon: Ghost,
    color: 'text-orange-400',
    borderColor: 'border-orange-500/20',
    summary: 'The psychological art of manipulation. We spill the tea on how bad actors ghost your security.',
    lessons: [
      { subtitle: 'Sense of Urgency', detail: 'Scammers force quick decisions. Premium defense starts with a slow breath. If they rush you, they are NPCs.' },
      { subtitle: 'Authority Mimicry', detail: 'Fake officials use fear as a weapon. Real authorities never ask for your gold or passwords.' }
    ]
  },
  {
    id: 'phish',
    title: 'The Neural Clone',
    icon: Flame,
    color: 'text-sky-400',
    borderColor: 'border-sky-500/20',
    summary: 'AI-driven phishing is the new frontier. Here is how to maintain your digital edge.',
    lessons: [
      { subtitle: 'Visual Discrepancy', detail: 'Cloned sites look 99% real. Look for the 1%—weird symbols in the URL or blurry logos.' },
      { subtitle: 'Voice Spoofing', detail: 'AI can mimic family voices. Always set a secret "panic word" with your loved ones.' }
    ]
  }
];

const LandingPage = ({ onLaunch }: { onLaunch: () => void }) => {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#020617] text-white selection:bg-sky-500/30 font-sans">
      {/* Premium Neural Background */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-sky-900/20 blur-[150px] rounded-full animate-blob" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-900/20 blur-[150px] rounded-full animate-blob animation-delay-2000" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full opacity-10 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:32px_32px]" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-8 pt-32 pb-40 flex flex-col items-center">
        {/* Elite Badge */}
        <div className="inline-flex items-center gap-3 px-6 py-2 rounded-full border border-sky-400/20 bg-sky-400/5 text-sky-400 mb-12 animate-in fade-in slide-in-from-top-6 duration-1000">
          <Sparkles className="w-4 h-4 text-sky-400" />
          <span className="text-[11px] font-black uppercase tracking-[0.5em]">Your AI Bodyguard for the Digital Age</span>
        </div>

        {/* Hero Section */}
        <div className="text-center space-y-8 max-w-5xl animate-in fade-in slide-in-from-bottom-12 duration-1000 fill-mode-both">
          <h1 className="text-8xl md:text-[12rem] font-black uppercase tracking-tighter leading-[0.8] italic bg-clip-text text-transparent bg-gradient-to-b from-white to-slate-500 pb-2">
            CYBE<span className="text-sky-500">.</span>
          </h1>
          <p className="text-xl md:text-3xl text-slate-400 font-bold max-w-3xl mx-auto leading-tight uppercase tracking-tight italic">
            Precision Defense for the <span className="text-white border-b-2 border-sky-500/30">Modern Digital Life.</span>
          </p>
          
          <div className="pt-16 flex flex-col items-center gap-8">
            <button 
              onClick={onLaunch}
              className="group relative bg-white text-black px-20 py-8 rounded-full font-black uppercase text-sm tracking-[0.3em] overflow-hidden transition-all active:scale-95 shadow-[0_0_100px_rgba(56,189,248,0.2)] hover:bg-sky-50"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:animate-shimmer" />
              <span className="relative z-10">Enter Defense Hub</span>
            </button>
            <div className="flex flex-col items-center gap-2">
              <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.8em]">Neural Protection • Version 2.5</p>
              <div className="w-1 h-12 bg-gradient-to-b from-sky-500 to-transparent rounded-full animate-pulse" />
            </div>
          </div>
        </div>

        {/* Highlight Section */}
        <div className="mt-32 grid grid-cols-1 md:grid-cols-3 gap-10 w-full animate-in fade-in duration-1000 delay-500 fill-mode-both">
          {[
            { title: 'VibeCheck', desc: 'Real-time link forensics & machine vision.', icon: Eye, color: 'sky' },
            { title: 'PanicRoom', desc: 'Autorative recovery for digital crisis.', icon: Activity, color: 'red' },
            { title: 'The Spill', desc: 'Elite intel on emerging social threats.', icon: Coffee, color: 'orange' }
          ].map((feat, i) => (
            <div key={i} className="bg-white/[0.02] backdrop-blur-2xl border border-white/5 p-12 rounded-[4rem] group hover:bg-white/[0.04] hover:border-sky-500/20 transition-all duration-700">
               <div className={`w-16 h-16 bg-${feat.color}-500/10 border border-${feat.color}-500/20 rounded-3xl flex items-center justify-center mb-10 shadow-xl group-hover:scale-110 transition-transform`}>
                 <feat.icon className={`w-8 h-8 text-${feat.color}-500`} />
               </div>
               <h3 className="text-3xl font-black uppercase tracking-tighter mb-4 italic">{feat.title}</h3>
               <p className="text-sm text-slate-500 font-bold uppercase leading-relaxed tracking-wide italic">{feat.desc}</p>
            </div>
          ))}
        </div>

        {/* Professional attribution Section */}
        <div className="mt-48 text-center space-y-12 w-full animate-in fade-in duration-1000 delay-700 fill-mode-both">
          <h2 className="text-[11px] font-black uppercase tracking-[1em] text-slate-600">The Architects</h2>
          
          <div className="bg-gradient-to-b from-white/[0.03] to-transparent backdrop-blur-3xl border border-white/5 p-16 rounded-[5rem] max-w-2xl mx-auto relative group">
             <div className="absolute -top-6 left-1/2 -translate-x-1/2 px-6 py-2 bg-sky-500 rounded-full shadow-[0_0_40px_rgba(56,189,248,0.4)]">
                <ShieldCheck className="w-6 h-6 text-white" />
             </div>
             <h4 className="text-4xl font-black uppercase tracking-tighter mb-3 italic bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">Nazmus Sakib & RAWA </h4>
             <p className="text-[12px] font-black uppercase tracking-[0.5em] text-sky-500">Chief Security Architect</p>
             <div className="mt-10 h-px w-32 bg-sky-500/20 mx-auto" />
             <p className="mt-8 text-[11px] font-black uppercase tracking-[0.6em] text-slate-500">CYBE TEAM</p>
          </div>
        </div>
      </div>
      
      <style>{`
        @keyframes shimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }
        .group:hover .animate-shimmer { animation: shimmer 1s infinite; }
      `}</style>
    </div>
  );
};

function CybeApp() {
  const [appMode, setAppMode] = useState<AppMode>('landing');
  const [showToast, setShowToast] = useState<string | null>(null);
  const [location, setLocation] = useState('Detecting Grid node...');
  const [isDetecting, setIsDetecting] = useState(false);
  
  const aiRef = useRef<GoogleGenAI | null>(null);

  useEffect(() => {
    aiRef.current = new GoogleGenAI({ apiKey: process.env.API_KEY });
    detectLocation();
  }, []);

  const detectLocation = () => {
    setIsDetecting(true);
    if (!navigator.geolocation) {
      setLocation('Global Hub');
      setIsDetecting(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          const res = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: `Identify the country and city for coordinates: ${latitude}, ${longitude}. Return ONLY "City, Country".`
          });
          const locText = res.text?.trim() || "Local Defense Node";
          setLocation(locText);
          if (appMode !== 'landing') toast(`CYBE. GRID SYNCED: ${locText}`);
        } catch {
          setLocation("Global Hub");
        } finally {
          setIsDetecting(false);
        }
      },
      () => {
        setLocation('Global Hub');
        setIsDetecting(false);
      }
    );
  };

  const toast = (msg: string) => {
    setShowToast(msg);
    setTimeout(() => setShowToast(null), 3000);
  };

  const navigateTo = (mode: AppMode) => setAppMode(mode);

  if (appMode === 'landing') {
    return <LandingPage onLaunch={() => navigateTo('home')} />;
  }

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 font-sans flex flex-col selection:bg-sky-500/30">
      {showToast && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[1000] bg-sky-600/90 backdrop-blur-xl text-white px-10 py-5 rounded-full shadow-[0_0_60px_rgba(2,132,199,0.3)] font-black text-[11px] uppercase tracking-[0.3em] animate-in fade-in slide-in-from-top-6 duration-500 flex items-center gap-4">
          <ShieldCheck className="w-4 h-4" />
          {showToast}
        </div>
      )}

      {/* Premium Header */}
      <header className="border-b border-white/[0.03] bg-[#020617]/60 backdrop-blur-2xl sticky top-0 z-[500] h-24 flex items-center px-10">
        <div className="max-w-6xl mx-auto w-full flex justify-between items-center">
          <div className="flex items-center gap-6 cursor-pointer group" onClick={() => navigateTo('home')}>
            <div className={`p-3 rounded-2xl transition-all duration-700 shadow-2xl ${appMode === 'panicroom' ? 'bg-red-500 shadow-red-500/20' : 'bg-sky-600 shadow-sky-600/20'} group-hover:rotate-12`}>
              <Shield className="w-7 h-7 text-white" />
            </div>
            <div className="flex flex-col -space-y-1">
              <h1 className="text-3xl font-black tracking-tighter uppercase italic leading-none">CYBE.</h1>
              <span className="text-[9px] font-black uppercase text-slate-500 tracking-[0.4em]">{location}</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
             <div className="hidden md:flex flex-col items-end mr-4">
                <span className="text-[10px] font-black uppercase text-sky-500 tracking-widest">Neural Link Active</span>
                <span className="text-[8px] font-bold text-slate-600 uppercase tracking-[0.2em]">Encrypted Session</span>
             </div>
             <button onClick={() => navigateTo('settings')} className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl transition-all border border-white/5">
               <Settings className="w-5 h-5 text-slate-400" />
             </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full p-10 relative z-10 overflow-y-auto scrollbar-thin">
        {appMode === 'home' && (
          <div className="space-y-16 animate-in fade-in duration-1000">
            {/* The Heart of CYBE. */}
            <div className="flex flex-col items-center justify-center py-24">
               <button onClick={() => navigateTo('panicroom')} className="group relative">
                 {/* Multi-ring pulse effect */}
                 <div className="absolute inset-0 rounded-full border border-red-500/20 animate-ping opacity-20" />
                 <div className="absolute inset-[-20px] rounded-full border border-red-500/10 animate-pulse delay-700" />
                 
                 <div className="w-80 h-80 rounded-full bg-red-950/5 border-2 border-red-500/10 flex items-center justify-center relative overflow-hidden transition-all duration-1000 group-hover:scale-105 group-hover:border-red-500/40 shadow-[0_0_100px_rgba(239,68,68,0.05)]">
                    <div className="absolute inset-0 bg-gradient-to-t from-red-500/10 to-transparent" />
                    <div className="flex items-center gap-3 h-24">
                      {[1,2,3,4,5,6,7,8,9].map(i => (
                        <div 
                          key={i} 
                          className="w-2.5 bg-red-500 rounded-full animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.5)]" 
                          style={{ height: (20 + Math.random()*80) + '%', animationDelay: `${i*0.1}s` }} 
                        />
                      ))}
                    </div>
                 </div>
                 <div className="mt-12 text-center">
                    <p className="text-xl font-black uppercase text-red-500 tracking-[0.5em] italic">PANIC ROOM</p>
                    <p className="text-[11px] text-slate-500 font-bold mt-3 uppercase tracking-widest italic leading-tight">Neural Emergency Sync Ready</p>
                 </div>
               </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 pb-20">
              <button onClick={() => navigateTo('vibecheck')} className="w-full bg-white/[0.02] rounded-[4rem] border-2 border-white/5 p-16 flex items-center justify-between group hover:bg-white/[0.04] hover:border-sky-500/40 transition-all shadow-3xl">
                <div className="flex items-center gap-10 text-left">
                  <div className="p-8 rounded-[2.5rem] bg-sky-500/5 text-sky-500 group-hover:bg-sky-500 group-hover:text-white transition-all shadow-2xl">
                    <Eye className="w-14 h-14" />
                  </div>
                  <div>
                    <h4 className="text-4xl font-black uppercase tracking-tighter italic">VibeCheck</h4>
                    <p className="text-[11px] text-slate-500 font-black uppercase tracking-[0.4em] mt-2 italic">Machine Vision Intel</p>
                  </div>
                </div>
                <ChevronRight className="w-10 h-10 text-slate-700 group-hover:text-sky-400 group-hover:translate-x-2 transition-all" />
              </button>
              
              <button onClick={() => navigateTo('thespill')} className="w-full bg-white/[0.02] rounded-[4rem] border-2 border-white/5 p-16 flex items-center justify-between group hover:bg-white/[0.04] hover:border-orange-500/40 transition-all shadow-3xl">
                <div className="flex items-center gap-10 text-left text-white">
                  <div className="p-8 rounded-[2.5rem] bg-orange-500/5 text-orange-500 group-hover:bg-orange-500 group-hover:text-white transition-all shadow-2xl">
                    <Ghost className="w-14 h-14" />
                  </div>
                  <div>
                    <h4 className="text-4xl font-black uppercase tracking-tighter italic">The Spill</h4>
                    <p className="text-[11px] text-slate-500 font-black uppercase tracking-[0.4em] mt-2 italic">Neural Threat Archive</p>
                  </div>
                </div>
                <ChevronRight className="w-10 h-10 text-slate-700 group-hover:text-orange-400 group-hover:translate-x-2 transition-all" />
              </button>
            </div>
          </div>
        )}

        {appMode === 'vibecheck' && aiRef.current && <GuardianMode ai={aiRef.current} onToast={toast} userLocation={location} />}
        
        {appMode === 'panicroom' && aiRef.current && (
          <MedicMode 
            ai={aiRef.current} 
            onToast={toast} 
            onReportSave={() => toast("Evidence Finalized.")} 
            userLocation={location}
          />
        )}

        {appMode === 'thespill' && (
          <div className="space-y-16 pb-24 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <section className="text-center space-y-8 pt-10">
               <div className="inline-flex items-center gap-4 px-8 py-3 rounded-full border border-orange-500/20 bg-orange-500/5 text-orange-400">
                  <Zap className="w-5 h-5 animate-pulse" />
                  <span className="text-[11px] font-black uppercase tracking-[0.5em]">Neural Defense Intel</span>
               </div>
               <h2 className="text-8xl font-black uppercase tracking-tighter italic bg-clip-text text-transparent bg-gradient-to-b from-white to-slate-500">The Spill</h2>
               <p className="text-slate-500 text-sm max-w-lg mx-auto font-bold uppercase tracking-[0.2em] italic">Maintain your edge with decrypted threat vectors.</p>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              {THE_SPILL_TOPICS.map((topic) => (
                <div key={topic.id} className={`bg-white/[0.02] rounded-[4.5rem] border-2 ${topic.borderColor} p-16 shadow-4xl relative overflow-hidden group transition-all duration-700 hover:bg-white/[0.03]`}>
                  <div className="absolute -top-16 -right-16 opacity-[0.03] group-hover:opacity-[0.06] transition-opacity duration-1000">
                    <topic.icon className="w-72 h-72" />
                  </div>
                  
                  <div className="p-8 rounded-[2.5rem] bg-slate-900/50 inline-block mb-12 border border-white/5 shadow-2xl">
                    <topic.icon className={`w-12 h-12 ${topic.color}`} />
                  </div>
                  
                  <h3 className="text-5xl font-black uppercase tracking-tighter mb-8 text-white leading-none italic">{topic.title}</h3>
                  <p className="text-sm text-slate-400 font-bold leading-relaxed mb-16 uppercase tracking-wider italic">{topic.summary}</p>
                  
                  <div className="space-y-10">
                    {topic.lessons.map((lesson, idx) => (
                      <div key={idx} className="bg-black/20 p-10 rounded-[3rem] border border-white/5 relative group/lesson overflow-hidden">
                        <div className="absolute left-0 top-0 w-2 h-full bg-sky-500/40 group-hover/lesson:bg-sky-500 transition-all" />
                        <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-sky-400 mb-5">{lesson.subtitle}</h4>
                        <p className="text-sm text-slate-300 font-medium leading-relaxed italic">{lesson.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {appMode === 'settings' && (
          <div className="bg-white/[0.02] rounded-[4.5rem] border-2 border-white/5 p-20 space-y-16 shadow-4xl animate-in fade-in max-w-4xl mx-auto">
            <h2 className="text-5xl font-black uppercase tracking-tighter italic">Settings</h2>
            
            <div className="space-y-10">
              <label className="text-[11px] font-black text-slate-500 uppercase tracking-[0.6em] px-4 flex items-center gap-4">
                <MapPin className="w-5 h-5 text-sky-500" /> DEFENSE NODE LOCATION
              </label>
              <div className="relative group">
                <input 
                  type="text" value={location} onChange={e => setLocation(e.target.value)} 
                  className="w-full bg-black/40 border-2 border-white/5 rounded-[2.5rem] px-10 py-8 text-lg font-bold focus:border-sky-500 outline-none transition-all shadow-inner text-white pr-24" 
                />
                <button 
                  onClick={detectLocation}
                  className="absolute right-8 top-1/2 -translate-y-1/2 p-4 bg-sky-600/10 hover:bg-sky-600/20 rounded-2xl transition-all border border-sky-500/20"
                >
                  {isDetecting ? <Loader2 className="w-6 h-6 text-sky-400 animate-spin" /> : <Crosshair className="w-6 h-6 text-sky-400" />}
                </button>
              </div>
            </div>
            
            <div className="pt-16 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-10">
              <button 
                onClick={() => setAppMode('landing')}
                className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-500 hover:text-white transition-all underline underline-offset-[12px] decoration-sky-500/40"
              >
                Sign Out to Secure Hub
              </button>
              <p className="text-[10px] font-black text-slate-700 uppercase tracking-[0.8em] italic">End-to-End Neural Encryption Active</p>
            </div>
          </div>
        )}
      </main>

      {/* Premium Tab Bar */}
      <nav className="shrink-0 h-32 bg-[#020617]/80 backdrop-blur-3xl border-t border-white/[0.03] flex items-center justify-around px-16 pb-8 z-[500] relative shadow-[0_-20px_50px_rgba(0,0,0,0.5)]">
        {[
          { id: 'home', icon: Home, label: 'Hub' },
          { id: 'thespill', icon: Ghost, label: 'Intel' },
          { id: 'settings', icon: Settings, label: 'Node' }
        ].map((item) => (
          <button 
            key={item.id}
            onClick={() => navigateTo(item.id as AppMode)} 
            className={`flex flex-col items-center gap-3 transition-all duration-500 ${appMode === item.id ? 'text-sky-400 scale-110' : 'text-slate-600 hover:text-slate-300'}`}
          >
            <item.icon className={`w-8 h-8 ${appMode === item.id ? 'drop-shadow-[0_0_10px_rgba(56,189,248,0.5)]' : ''}`} />
            <span className="text-[10px] font-black uppercase tracking-[0.5em]">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

const root = createRoot(document.getElementById('root')!);
root.render(<CybeApp />);
