import React, { useState, useEffect } from 'react';
import { Sliders, RefreshCw, TrendingDown, ArrowDownRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import { API_BASE_URL } from '../config';

export default function WhatIfSimulator({ initialPatientData }) {
  const baseData = initialPatientData || {
    Age: 65,
    BloodPressure: 155,
    GlucoseLevel: 190,
    BMI: 30.5,
    DaysInHospital: 8,
    NumPriorVisits: 3,
    Diabetes: 1,
    HeartRate: 88,
    OxygenSaturation: 93,
    Hypertension: 1,
    NumMedications: 14,
    EmergencyVisits: 2,
    SerumCreatinine: 1.8,
    Hemoglobin: 10.5,
    PrimaryDiagnosis: 0,
    DischargeLocation: 1,
  };

  const [simData, setSimData] = useState({ ...baseData });
  const [basePrediction, setBasePrediction] = useState(null);
  const [simPrediction, setSimPrediction] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fetch initial base prediction
  useEffect(() => {
    runSim(simData);
  }, []);

  const runSim = async (dataToRun) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dataToRun),
      });

      if (res.ok) {
        const json = await res.json();
        if (!basePrediction) {
          setBasePrediction(json);
        }
        setSimPrediction(json);
      }
    } catch (err) {
      console.error('Simulator error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSliderChange = (field, val) => {
    const updated = { ...simData, [field]: val };
    setSimData(updated);
    runSim(updated);
  };

  const baseProb = basePrediction?.readmission_probability || 0;
  const simProb = simPrediction?.readmission_probability || 0;
  const delta = simProb - baseProb;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="glass-card rounded-2xl p-6 border border-sky-500/20">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20">
            <Sliders className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Clinical What-If Intervention Simulator</h2>
            <p className="text-xs text-slate-400">
              Adjust modifiable clinical biomarkers (BP, Glucose, Oxygen, Medications) in real-time to simulate risk reduction strategies before discharge.
            </p>
          </div>
        </div>
      </div>

      {/* Comparison Delta Hero */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Baseline Risk Card */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800 text-center">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Baseline Risk</span>
          <div className="text-3xl font-extrabold text-slate-200 mt-2">
            {baseProb.toFixed(1)}%
          </div>
          <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-800 text-slate-400 border border-slate-700">
            {basePrediction?.risk_status || 'INITIAL'}
          </span>
        </div>

        {/* Live Simulated Risk Card */}
        <div className="glass-card rounded-2xl p-5 border border-sky-500/30 text-center bg-sky-950/20 relative">
          <span className="text-xs font-bold text-sky-400 uppercase tracking-wider">Simulated Risk</span>
          <div className="text-3xl font-extrabold text-sky-300 mt-2">
            {simProb.toFixed(1)}%
          </div>
          <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-sky-500/20 text-sky-300 border border-sky-500/40">
            {simPrediction?.risk_status || 'SIMULATED'}
          </span>

          {loading && (
            <div className="absolute top-2 right-2">
              <RefreshCw className="w-3.5 h-3.5 text-sky-400 animate-spin" />
            </div>
          )}
        </div>

        {/* Delta Change Card */}
        <div className={`glass-card rounded-2xl p-5 border text-center ${
          delta < 0 ? 'border-emerald-500/30 bg-emerald-950/20' : delta > 0 ? 'border-rose-500/30 bg-rose-950/20' : 'border-slate-800'
        }`}>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Intervention Impact</span>
          <div className={`text-3xl font-extrabold mt-2 flex items-center justify-center gap-1 ${
            delta < 0 ? 'text-emerald-400' : delta > 0 ? 'text-rose-400' : 'text-slate-400'
          }`}>
            {delta < 0 ? <TrendingDown className="w-7 h-7" /> : null}
            {delta > 0 ? '+' : ''}{delta.toFixed(1)}%
          </div>
          <p className="text-xs text-slate-300 mt-1">
            {delta < 0 ? 'Risk Reduced 🎉' : delta > 0 ? 'Risk Increased ⚠️' : 'No Change'}
          </p>
        </div>
      </div>

      {/* Sliders Grid */}
      <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-6">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider border-b border-slate-800 pb-3">
          Interactive Parameter Controls
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* BP Slider */}
          <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 space-y-2">
            <div className="flex justify-between items-center text-xs font-semibold">
              <span className="text-slate-300">Systolic Blood Pressure</span>
              <span className="text-sky-400 font-bold">{simData.BloodPressure} mmHg</span>
            </div>
            <input
              type="range"
              min="90"
              max="200"
              value={simData.BloodPressure}
              onChange={(e) => handleSliderChange('BloodPressure', parseInt(e.target.value))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-medium">
              <span>90 (Optimal)</span>
              <span>140 (Target)</span>
              <span>200 (Severe)</span>
            </div>
          </div>

          {/* Glucose Slider */}
          <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 space-y-2">
            <div className="flex justify-between items-center text-xs font-semibold">
              <span className="text-slate-300">Fasting Glucose Level</span>
              <span className="text-sky-400 font-bold">{simData.GlucoseLevel} mg/dL</span>
            </div>
            <input
              type="range"
              min="70"
              max="350"
              value={simData.GlucoseLevel}
              onChange={(e) => handleSliderChange('GlucoseLevel', parseInt(e.target.value))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-medium">
              <span>70 (Normal)</span>
              <span>140 (Controlled)</span>
              <span>350 (Hyperglycemic)</span>
            </div>
          </div>

          {/* SpO2 Slider */}
          <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 space-y-2">
            <div className="flex justify-between items-center text-xs font-semibold">
              <span className="text-slate-300">Oxygen Saturation (SpO2)</span>
              <span className="text-emerald-400 font-bold">{simData.OxygenSaturation}%</span>
            </div>
            <input
              type="range"
              min="80"
              max="100"
              value={simData.OxygenSaturation}
              onChange={(e) => handleSliderChange('OxygenSaturation', parseInt(e.target.value))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-medium">
              <span>80% (Hypoxic)</span>
              <span>95% (Target)</span>
              <span>100% (Optimal)</span>
            </div>
          </div>

          {/* Medications Count Slider */}
          <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 space-y-2">
            <div className="flex justify-between items-center text-xs font-semibold">
              <span className="text-slate-300">Total Medications Regimen</span>
              <span className="text-amber-400 font-bold">{simData.NumMedications} meds</span>
            </div>
            <input
              type="range"
              min="1"
              max="25"
              value={simData.NumMedications}
              onChange={(e) => handleSliderChange('NumMedications', parseInt(e.target.value))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-medium">
              <span>1 (Simple)</span>
              <span>8 (Moderate)</span>
              <span>25 (Polypharmacy)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
