import React from 'react';
import { Activity, Stethoscope, Sliders, AlertCircle, Globe } from 'lucide-react';
import { LANGUAGES } from '../i18n';

export default function Navbar({ activeTab, setActiveTab, isApiConnected, lang, setLang, t }) {
  const tabs = [
    { id: 'predict', label: t.tabAssessment, icon: Stethoscope },
    { id: 'simulator', label: t.tabSimulator, icon: Sliders },
  ];

  return (
    <header className="sticky top-0 z-50 bg-[#040711]/80 backdrop-blur-xl border-b border-cyan-500/15 px-4 lg:px-8 py-3 shadow-[0_8px_32px_rgba(0,0,0,0.6)]">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Brand, Status & Language Toggle */}
        <div className="flex items-center gap-2.5 w-full md:w-auto justify-between md:justify-start">
          <div className="flex items-center gap-2.5">
            <div className="relative p-2.5 bg-gradient-to-br from-cyan-400 via-sky-500 to-emerald-400 rounded-xl shadow-[0_0_20px_rgba(34,211,238,0.35)]">
              <Activity className="w-5 h-5 text-slate-950 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black tracking-tight bg-gradient-to-r from-white via-cyan-100 to-cyan-400 bg-clip-text text-transparent">
                  MediAI
                </h1>
                <span className="hidden sm:inline-block text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-400/25">
                  Neural v4.0
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-slate-400 tracking-wide">
                {t.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Structured Multi-Language Switcher */}
            <div
              className="grid grid-cols-3 items-center bg-slate-900/95 border border-slate-700/80 rounded-full p-0.5 shrink-0"
              role="group"
              aria-label="Language Switcher"
            >
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLang(l.code)}
                  title={l.label}
                  className={`smooth-btn w-9 sm:w-10 py-1 rounded-full text-[11px] font-bold text-center transition ${
                    lang === l.code
                      ? 'bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {l.short}
                </button>
              ))}
            </div>

            {/* Live Status Pill */}
            {isApiConnected ? (
              <span className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 px-2.5 py-1 rounded-full">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                </span>
                <span className="hidden xs:inline sm:inline">{t.online}</span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-[11px] font-mono text-rose-300 bg-rose-500/10 border border-rose-500/30 px-2.5 py-1 rounded-full">
                <AlertCircle className="w-3.5 h-3.5" />
                <span className="hidden xs:inline sm:inline">{t.offline}</span>
              </span>
            )}
          </div>
        </div>

        {/* Sleek Pill Navigation — 2-col grid on phones, inline pills on tablet/laptop */}
        <nav className="grid grid-cols-2 md:flex items-center gap-1 bg-slate-900/70 p-1 rounded-2xl border border-slate-800/80 backdrop-blur-md w-full md:w-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`smooth-btn flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 md:py-2 rounded-xl text-[11px] sm:text-xs font-semibold whitespace-nowrap ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 font-bold shadow-[0_0_18px_rgba(34,211,238,0.35)]'
                    : 'text-slate-400 hover:text-cyan-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-slate-950' : 'text-slate-400'}`} />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
