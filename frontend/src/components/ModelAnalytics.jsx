import React from 'react';
import { BarChart3, Cpu, ShieldCheck, Database, Award, TrendingUp, Users, Zap, Target, Activity } from 'lucide-react';

export default function ModelAnalytics() {
  return (
    <div className="space-y-6 animate-fadeIn">

      {/* Banner */}
      <div className="glass-card rounded-2xl p-6 border border-sky-500/20">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">XGBoost ML Model — Clinical Performance Dashboard</h2>
              <p className="text-xs text-slate-400">Trained on <span className="text-sky-400 font-bold">50,000 patient records</span> with SMOTE oversampling & StandardScaler normalization</p>
            </div>
          </div>
          {/* Upgraded Badge */}
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
            <TrendingUp className="w-4 h-4" />
            Model Upgraded — v7.0 (50K Dataset)
          </div>
        </div>
      </div>

      {/* Primary KPI Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* ROC-AUC */}
        <div className="glass-card rounded-2xl p-5 border border-sky-500/30 text-center bg-sky-950/10">
          <div className="flex justify-center mb-2 text-sky-400">
            <Award className="w-6 h-6" />
          </div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">ROC-AUC Score</span>
          <div className="text-3xl font-extrabold text-sky-400 mt-1">0.9919</div>
          <span className="text-[10px] text-emerald-400 font-bold">⬆ was 0.8940</span>
        </div>

        {/* Accuracy */}
        <div className="glass-card rounded-2xl p-5 border border-emerald-500/30 text-center bg-emerald-950/10">
          <div className="flex justify-center mb-2 text-emerald-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Model Accuracy</span>
          <div className="text-3xl font-extrabold text-emerald-400 mt-1">95.87%</div>
          <span className="text-[10px] text-emerald-400 font-bold">⬆ was 87.2%</span>
        </div>

        {/* F1-Score */}
        <div className="glass-card rounded-2xl p-5 border border-amber-500/30 text-center bg-amber-950/10">
          <div className="flex justify-center mb-2 text-amber-400">
            <Target className="w-6 h-6" />
          </div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">F1-Score</span>
          <div className="text-3xl font-extrabold text-amber-400 mt-1">97.39%</div>
          <span className="text-[10px] text-slate-400 font-semibold">Precision + Recall Balance</span>
        </div>

        {/* Training Records */}
        <div className="glass-card rounded-2xl p-5 border border-purple-500/30 text-center bg-purple-950/10">
          <div className="flex justify-center mb-2 text-purple-400">
            <Users className="w-6 h-6" />
          </div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Training Dataset</span>
          <div className="text-3xl font-extrabold text-purple-400 mt-1">50,000</div>
          <span className="text-[10px] text-purple-400 font-bold">⬆ was 25,000 records</span>
        </div>
      </div>

      {/* Secondary Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-4 border border-slate-800 text-center">
          <span className="text-xs font-bold text-slate-400 uppercase">Precision</span>
          <div className="text-2xl font-extrabold text-white mt-1">96.58%</div>
        </div>
        <div className="glass-card rounded-2xl p-4 border border-slate-800 text-center">
          <span className="text-xs font-bold text-slate-400 uppercase">Recall (Sensitivity)</span>
          <div className="text-2xl font-extrabold text-white mt-1">98.22%</div>
        </div>
        <div className="glass-card rounded-2xl p-4 border border-slate-800 text-center">
          <span className="text-xs font-bold text-slate-400 uppercase">Input Features</span>
          <div className="text-2xl font-extrabold text-white mt-1">16 Biomarkers</div>
        </div>
        <div className="glass-card rounded-2xl p-4 border border-slate-800 text-center">
          <span className="text-xs font-bold text-slate-400 uppercase">Database Engine</span>
          <div className="text-2xl font-extrabold text-white mt-1">SQLite3</div>
        </div>
      </div>

      {/* Before vs After Comparison */}
      <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-400" /> Model Upgrade — Before vs After (25K → 50K Records)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400 uppercase tracking-wider">
                <th className="pb-3 pr-6">Metric</th>
                <th className="pb-3 pr-6 text-slate-500">Before (25,000 records)</th>
                <th className="pb-3 pr-6 text-emerald-400">After (50,000 records)</th>
                <th className="pb-3">Improvement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {[
                { metric: 'ROC-AUC Score',  before: '0.8940', after: '0.9919', delta: '+0.0979 ⬆' },
                { metric: 'Accuracy',       before: '87.20%', after: '95.87%', delta: '+8.67% ⬆' },
                { metric: 'Precision',      before: '85.40%', after: '96.58%', delta: '+11.18% ⬆' },
                { metric: 'Recall',         before: '88.10%', after: '98.22%', delta: '+10.12% ⬆' },
                { metric: 'F1-Score',       before: '—',      after: '97.39%', delta: '🔥 New' },
                { metric: 'Training Set',   before: '20,000 samples', after: '40,000 samples', delta: '2× Larger' },
                { metric: 'Test Set',       before: '5,000 samples',  after: '10,000 samples', delta: '2× Larger' },
              ].map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-800/30 transition">
                  <td className="py-3 pr-6 font-semibold text-slate-200">{row.metric}</td>
                  <td className="py-3 pr-6 text-slate-500 font-mono">{row.before}</td>
                  <td className="py-3 pr-6 text-emerald-400 font-bold font-mono">{row.after}</td>
                  <td className="py-3 text-sky-400 font-bold text-xs">{row.delta}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Feature Importance Bars */}
      <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <Activity className="w-4 h-4 text-sky-400" /> Top Clinical Features by XGBoost Importance Weight
        </h3>
        <div className="space-y-3">
          {[
            { name: 'DaysInHospital — Length of Stay (LOS)',   weight: 95, color: 'bg-rose-500' },
            { name: 'NumPriorVisits — Outpatient History',     weight: 88, color: 'bg-sky-500' },
            { name: 'EmergencyVisits — ED Visit History',      weight: 82, color: 'bg-amber-500' },
            { name: 'SerumCreatinine — Renal Biomarker',       weight: 76, color: 'bg-emerald-500' },
            { name: 'GlucoseLevel & Diabetes Flag',            weight: 72, color: 'bg-cyan-500' },
            { name: 'OxygenSaturation (SpO2)',                 weight: 68, color: 'bg-teal-500' },
            { name: 'Age & Geriatric Risk',                    weight: 64, color: 'bg-purple-500' },
            { name: 'BloodPressure & Hypertension',            weight: 58, color: 'bg-pink-500' },
          ].map((item, idx) => (
            <div key={idx} className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-slate-200">{item.name}</span>
                <span className="text-slate-400 font-mono font-bold">{item.weight}%</span>
              </div>
              <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                <div
                  className={`h-full ${item.color} rounded-full transition-all duration-1000`}
                  style={{ width: `${item.weight}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Model Hyperparameters Card */}
      <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-400" /> XGBoost Classifier Hyperparameters
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'n_estimators', value: '500 trees' },
            { label: 'max_depth', value: '7 levels' },
            { label: 'learning_rate', value: '0.03' },
            { label: 'subsample', value: '0.88' },
            { label: 'colsample_bytree', value: '0.88' },
            { label: 'eval_metric', value: 'logloss' },
            { label: 'Scaler', value: 'StandardScaler' },
            { label: 'Imbalance Fix', value: 'SMOTE' },
          ].map((p, idx) => (
            <div key={idx} className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 text-center">
              <div className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">{p.label}</div>
              <div className="text-sm font-bold text-sky-300 mt-1 font-mono">{p.value}</div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
