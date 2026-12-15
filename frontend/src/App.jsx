import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import ClinicalPredictor from './components/ClinicalPredictor';
import WhatIfSimulator from './components/WhatIfSimulator';
import { API_BASE_URL } from './config';
import { TRANSLATIONS } from './i18n';

export default function App() {
  const [activeTab, setActiveTab] = useState('predict');
  const [isApiConnected, setIsApiConnected] = useState(false);
  const [currentPrediction, setCurrentPrediction] = useState(null);
  const [currentPatientData, setCurrentPatientData] = useState(null);
  const [lang, setLang] = useState(() => localStorage.getItem('mediai_lang') || 'en');

  const handleSetLang = (code) => {
    setLang(code);
    localStorage.setItem('mediai_lang', code);
  };

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/health`);
        setIsApiConnected(res.ok);
      } catch {
        setIsApiConnected(false);
      }
    };

    checkHealth();
    const interval = setInterval(checkHealth, 8000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-[#040711] bg-cyber-grid text-slate-100 font-sans flex flex-col relative overflow-x-hidden">
      {/* Subtle Ambient Futuristic Glow Orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="animate-orbFloat absolute -top-40 left-1/4 w-[520px] h-[520px] rounded-full bg-cyan-500/10 blur-[130px]" />
        <div className="animate-orbFloatSlow absolute top-1/3 -right-32 w-[420px] h-[420px] rounded-full bg-emerald-500/8 blur-[130px]" />
        <div className="animate-orbFloat absolute -bottom-40 left-1/3 w-[480px] h-[480px] rounded-full bg-sky-600/10 blur-[140px]" />
      </div>

      {/* Top HUD Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isApiConnected={isApiConnected}
        lang={lang}
        setLang={handleSetLang}
        t={t}
      />

      {/* Main View Container */}
      <main key={activeTab} className="animate-fadeIn relative z-10 flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6">
        {activeTab === 'predict' && (
          <ClinicalPredictor
            onPredictionComplete={(result) => setCurrentPrediction(result)}
            currentPrediction={currentPrediction}
            currentPatientData={currentPatientData}
            setCurrentPatientData={setCurrentPatientData}
            t={t}
          />
        )}

        {activeTab === 'simulator' && (
          <WhatIfSimulator initialPatientData={currentPatientData} />
        )}
      </main>

      {/* Minimal HUD Footer */}
      <footer className="relative z-10 border-t border-slate-800/60 bg-[#040711]/80 backdrop-blur-md py-5 text-xs text-slate-500">
        <div className="max-w-6xl mx-auto px-4 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-2">
          <p className="tracking-wide">
            <span className="text-slate-300 font-semibold">MediAI</span> · {t.subtitle}
          </p>
          <p className="flex items-center gap-2 font-mono text-[11px]">
            <span className={`w-2 h-2 rounded-full ${isApiConnected ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-rose-500'}`} />
            {API_BASE_URL}
          </p>
        </div>
      </footer>
    </div>
  );
}
