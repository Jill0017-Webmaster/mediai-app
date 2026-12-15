import React, { useState, useRef } from 'react';
import {
  User, Activity, Heart, Sparkles, Send, RefreshCw, Upload,
  FileText, CheckCircle2, AlertCircle, Download, ChevronDown,
  ChevronUp, RotateCcw, Zap
} from 'lucide-react';
import RiskResults from './RiskResults';
import { API_BASE_URL } from '../config';
import { TRANSLATIONS } from '../i18n';

const DEFAULT_PATIENT = {
  PatientName: '',
  PatientID: '',
  Gender: 0,
  WardType: 0,
  Age: 50,
  BloodPressure: 122,
  GlucoseLevel: 102,
  BMI: 24.5,
  DaysInHospital: 3,
  NumPriorVisits: 1,
  Diabetes: 0,
  HeartRate: 76,
  OxygenSaturation: 97,
  Hypertension: 0,
  NumMedications: 4,
  EmergencyVisits: 0,
  SerumCreatinine: 1.0,
  Hemoglobin: 13.0,
  PrimaryDiagnosis: 4,
  DischargeLocation: 0,
  ChestPain: 0,
  ShortnessOfBreath: 0,
  Fatigue: 0,
  Swelling: 0,
  Dizziness: 0,
  Nausea: 0,
  Fever: 36.8,
  PainScore: 0,
};

const PRESET_PROFILES = [
  {
    name: 'High Risk (Cardiac)',
    dot: 'bg-rose-400',
    data: {
      ...DEFAULT_PATIENT,
      PatientName: 'Ramesh Patel',
      PatientID: 'MH-2024-00142',
      Gender: 0,
      WardType: 1,
      Age: 74,
      BloodPressure: 158,
      GlucoseLevel: 215,
      BMI: 33.5,
      DaysInHospital: 12,
      NumPriorVisits: 6,
      Diabetes: 1,
      HeartRate: 98,
      OxygenSaturation: 92,
      Hypertension: 1,
      NumMedications: 18,
      EmergencyVisits: 4,
      SerumCreatinine: 2.2,
      Hemoglobin: 9.8,
      PrimaryDiagnosis: 0,
      DischargeLocation: 2,
      ChestPain: 2,
      ShortnessOfBreath: 2,
      Fatigue: 2,
      Swelling: 2,
      Dizziness: 1,
      Fever: 37.4,
      PainScore: 5,
    },
  },
  {
    name: 'Medium Risk (COPD)',
    dot: 'bg-amber-400',
    data: {
      ...DEFAULT_PATIENT,
      PatientName: 'Sunita Sharma',
      PatientID: 'MH-2024-00891',
      Gender: 1,
      WardType: 0,
      Age: 62,
      BloodPressure: 135,
      GlucoseLevel: 175,
      BMI: 28.4,
      DaysInHospital: 6,
      NumPriorVisits: 3,
      Diabetes: 1,
      HeartRate: 84,
      OxygenSaturation: 94,
      Hypertension: 1,
      NumMedications: 9,
      EmergencyVisits: 2,
      SerumCreatinine: 1.2,
      Hemoglobin: 11.4,
      PrimaryDiagnosis: 1,
      DischargeLocation: 1,
      ShortnessOfBreath: 2,
      Fatigue: 1,
      Swelling: 1,
      PainScore: 2,
    },
  },
  {
    name: 'Low Risk (Recovery)',
    dot: 'bg-emerald-400',
    data: {
      ...DEFAULT_PATIENT,
      PatientName: 'Amit Verma',
      PatientID: 'MH-2024-01205',
      Gender: 0,
      WardType: 2,
      Age: 38,
      BloodPressure: 118,
      GlucoseLevel: 95,
      BMI: 23.8,
      DaysInHospital: 3,
      NumPriorVisits: 0,
      Diabetes: 0,
      HeartRate: 72,
      OxygenSaturation: 99,
      Hypertension: 0,
      NumMedications: 4,
      EmergencyVisits: 0,
      SerumCreatinine: 0.9,
      Hemoglobin: 14.2,
      PrimaryDiagnosis: 4,
      DischargeLocation: 0,
      Fatigue: 1,
      Fever: 36.6,
      PainScore: 1,
    },
  },
];

export default function ClinicalPredictor({
  onPredictionComplete,
  currentPrediction,
  currentPatientData,
  setCurrentPatientData,
  t = TRANSLATIONS.en,
}) {
  const [formData, setFormData] = useState(currentPatientData || PRESET_PROFILES[0].data);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // PDF Scanner & Auto-Predict state
  const [labLoading, setLabLoading] = useState(false);
  const [labResult, setLabResult] = useState(null);
  const [labError, setLabError] = useState(null);
  const [autoPredict, setAutoPredict] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [toast, setToast] = useState(null);

  const fileInputRef = useRef(null);
  const resultsRef = useRef(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const loadPreset = (preset) => {
    setFormData(preset.data);
    setError(null);
    setLabResult(null);
    setLabError(null);
    showToast(`Loaded ${preset.name} profile`);
  };

  const handleReset = () => {
    setFormData(DEFAULT_PATIENT);
    setLabResult(null);
    setLabError(null);
    setError(null);
    setCurrentPatientData(null);
    onPredictionComplete(null);
    showToast('Form and prediction cleared');
  };

  const scrollToResults = () => {
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);
  };

  const processPdfFile = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setLabError('Please upload a valid .pdf file.');
      return;
    }

    setLabLoading(true);
    setLabError(null);
    setError(null);

    try {
      const data = new FormData();
      data.append('file', file);

      const endpoint = autoPredict ? '/predict-from-pdf' : '/extract-lab-report';
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        body: data,
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => null);
        throw new Error(errJson?.detail || `Failed with status ${response.status}`);
      }

      const res = await response.json();

      if (autoPredict && res.extraction && res.prediction) {
        const mergedData = { ...DEFAULT_PATIENT, ...res.patient_data };
        setFormData(mergedData);
        setLabResult(res.extraction);
        setCurrentPatientData(mergedData);
        onPredictionComplete(res.prediction);
        showToast(
          `Scanned ${res.extraction.fields_found} fields (${res.extraction.extraction_method.toUpperCase()}) & predicted ${res.prediction.risk_status} risk`
        );
        scrollToResults();
      } else if (res.extracted_values) {
        setFormData((prev) => ({ ...prev, ...res.extracted_values }));
        setLabResult(res);
        showToast(`Extracted ${res.fields_found} values (${res.extraction_method?.toUpperCase() || 'TEXT'})`);
      }
    } catch (err) {
      console.error('Lab report upload error:', err);
      setLabError(err.message || 'Could not process this PDF.');
    } finally {
      setLabLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleLabUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) processPdfFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processPdfFile(file);
  };

  const handleLoadSampleLab = async () => {
    setLabLoading(true);
    setLabError(null);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/extract-sample-lab-report`, {
        method: 'POST',
      });
      if (!response.ok) {
        const errJson = await response.json().catch(() => null);
        throw new Error(errJson?.detail || `Failed with status ${response.status}`);
      }

      const res = await response.json();
      const updatedForm = { ...formData, ...res.extracted_values };
      setFormData(updatedForm);
      setLabResult(res);

      if (autoPredict) {
        const predResp = await fetch(`${API_BASE_URL}/predict`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedForm),
        });
        if (predResp.ok) {
          const pred = await predResp.json();
          setCurrentPatientData(updatedForm);
          onPredictionComplete(pred);
          showToast(`Sample PDF scanned & predicted: ${pred.risk_status} Risk`);
          scrollToResults();
          return;
        }
      }
      showToast(`Sample PDF extracted (${res.fields_found} fields)`);
    } catch (err) {
      console.error('Error loading sample lab report:', err);
      setLabError(err.message || 'Failed to load sample lab report.');
    } finally {
      setLabLoading(false);
    }
  };

  const handleDownloadSamplePDF = () => {
    window.open(`${API_BASE_URL}/sample-lab-report/download`, '_blank');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }

      const result = await response.json();
      setCurrentPatientData(formData);
      onPredictionComplete(result);
      scrollToResults();
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to communicate with backend.');
    } finally {
      setLoading(false);
    }
  };

  // Highlight abnormal clinical inputs cleanly
  const inputBorder = (isAlert, focusColor = 'focus:border-sky-500') =>
    isAlert
      ? 'border-amber-500/60 bg-amber-950/10 focus:border-amber-400'
      : `border-slate-700 bg-slate-900 ${focusColor}`;

  const activeConditions = [
    formData.Diabetes === 1 && 'Diabetes',
    formData.Hypertension === 1 && 'Hypertension',
    formData.ChestPain > 0 && 'Chest Pain',
    formData.ShortnessOfBreath > 0 && 'Dyspnea',
  ].filter(Boolean);

  return (
    <div className="space-y-5 sm:space-y-6 pb-24 sm:pb-0 animate-fadeIn">
      {/* Floating Toast */}
      {toast && (
        <div className="animate-toastSlideIn fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-50 px-4 py-3 sm:py-2.5 rounded-xl bg-slate-900/95 border border-emerald-500/40 text-emerald-300 text-xs font-semibold shadow-2xl flex items-center justify-center sm:justify-start gap-2 backdrop-blur-md">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* STEP 1: Futuristic PDF Scanner & Quick Presets */}
      <div className="glass-card rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-cyan-500/20 relative overflow-hidden space-y-5">
        {labLoading && (
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-slate-900 overflow-hidden">
            <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-scanSweep" />
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-2xl bg-cyan-500/10 text-cyan-300 border border-cyan-400/25 shadow-[0_0_20px_rgba(34,211,238,0.15)]">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
                  {t.scannerBadge}
                </span>
                <h3 className="text-base font-bold text-white tracking-tight">{t.scannerTitle}</h3>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {t.scannerDesc}
              </p>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer select-none bg-slate-950/70 px-3.5 py-2 rounded-xl border border-slate-800 hover:border-cyan-500/30 transition">
            <input
              type="checkbox"
              checked={autoPredict}
              onChange={(e) => setAutoPredict(e.target.checked)}
              className="accent-cyan-400 w-3.5 h-3.5"
            />
            <Zap className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-medium">{t.autoPredict}</span>
          </label>
        </div>

        {/* Futuristic Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border border-dashed p-5 transition-all duration-200 flex flex-col md:flex-row items-center justify-between gap-4 ${
            isDragging
              ? 'border-cyan-400 bg-cyan-500/10 shadow-[0_0_30px_rgba(34,211,238,0.2)]'
              : 'border-slate-700/80 bg-slate-950/50 hover:border-cyan-500/40'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleLabUpload}
            accept="application/pdf"
            className="hidden"
          />

          <div className="flex items-center gap-3.5 text-center md:text-left">
            <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-cyan-400 hidden md:flex">
              <Upload className="w-4 h-4" />
            </div>
            <div className="text-xs text-slate-300">
              <span className="font-semibold text-white">{t.dropTitle}</span> or{' '}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={labLoading}
                className="text-cyan-400 hover:text-cyan-300 font-semibold underline underline-offset-4"
              >
                {t.orBrowse}
              </button>
              <p className="text-[11px] text-slate-500 mt-1">
                {t.dropHint}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full md:w-auto shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={labLoading}
              className="smooth-btn sm:hidden w-full min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Upload className="w-4 h-4" /> {t.choosePhone}
            </button>
            <button
              type="button"
              onClick={handleLoadSampleLab}
              disabled={labLoading}
              className="smooth-btn w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.3)] flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" /> {t.trySample}
            </button>
            <button
              type="button"
              onClick={handleDownloadSamplePDF}
              className="text-[11px] text-slate-400 hover:text-cyan-300 flex items-center justify-center gap-1 py-1 transition"
              title="Download Sample PDF"
            >
              <Download className="w-3.5 h-3.5" /> {t.sampleBtn}
            </button>
          </div>
        </div>

        {/* Loading / Error / Unified Summary */}
        {labLoading && (
          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-emerald-500/30 flex items-center gap-3 text-xs text-slate-200">
            <RefreshCw className="w-4 h-4 text-emerald-400 animate-spin shrink-0" />
            <span>Reading PDF & running OCR if needed, then predicting readmission risk...</span>
          </div>
        )}

        {labError && (
          <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/30 text-rose-300 flex items-center gap-2.5 text-xs">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{labError}</span>
          </div>
        )}

        {labResult && !labLoading && (
          <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-semibold text-emerald-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Extracted {labResult.fields_found} clinical fields</span>
                {labResult.extraction_method && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] uppercase border border-slate-700">
                    {labResult.extraction_method}
                  </span>
                )}
              </div>
              {labResult.warnings?.length > 0 && (
                <span className="text-[11px] text-amber-300 font-medium">
                  {labResult.warnings.length} abnormal flag{labResult.warnings.length > 1 ? 's' : ''} detected
                </span>
              )}
            </div>

            {labResult.warnings?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {labResult.warnings.map((w, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded-lg bg-amber-950/40 border border-amber-500/30 text-[11px] text-amber-200"
                  >
                    {w}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Quick Preset Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
          <span className="text-[11px] text-slate-400 font-medium">{t.orPreset}</span>
          <div className="flex flex-wrap gap-2">
            {PRESET_PROFILES.map((p, i) => {
              const label = i === 0 ? t.presetHigh : i === 1 ? t.presetMedium : t.presetLow;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => loadPreset(p)}
                  className="smooth-btn px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5"
                >
                  <span className={`w-2 h-2 rounded-full ${p.dot}`} />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* STEP 2: Review & Edit Clinical Inputs */}
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Section A: Vitals & Blood Labs */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
              <Activity className="w-4 h-4" /> {t.step2Vitals}
            </div>
            <span className="text-[11px] text-slate-500">{t.abnormalHint}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">{t.bp}</label>
              <input
                type="number"
                min="60"
                max="220"
                value={formData.BloodPressure}
                onChange={(e) => handleChange('BloodPressure', parseInt(e.target.value) || 120)}
                className={`w-full border rounded-xl px-3 py-2 text-sm text-white focus:outline-none ${inputBorder(formData.BloodPressure >= 140, 'focus:border-emerald-500')}`}
              />
              <span className="text-[10px] text-slate-500">Normal: &lt;120 mmHg</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">{t.glucose}</label>
              <input
                type="number"
                min="50"
                max="450"
                value={formData.GlucoseLevel}
                onChange={(e) => handleChange('GlucoseLevel', parseInt(e.target.value) || 100)}
                className={`w-full border rounded-xl px-3 py-2 text-sm text-white focus:outline-none ${inputBorder(formData.GlucoseLevel >= 126, 'focus:border-emerald-500')}`}
              />
              <span className="text-[10px] text-slate-500">Normal: 70–99 mg/dL</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">{t.hb}</label>
              <input
                type="number"
                step="0.1"
                min="5"
                max="20"
                value={formData.Hemoglobin}
                onChange={(e) => handleChange('Hemoglobin', parseFloat(e.target.value) || 12.0)}
                className={`w-full border rounded-xl px-3 py-2 text-sm text-white focus:outline-none ${inputBorder(formData.Hemoglobin < 12, 'focus:border-emerald-500')}`}
              />
              <span className="text-[10px] text-slate-500">Normal: 12.0–17.0 g/dL</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">{t.creatinine}</label>
              <input
                type="number"
                step="0.1"
                min="0.4"
                max="10"
                value={formData.SerumCreatinine}
                onChange={(e) => handleChange('SerumCreatinine', parseFloat(e.target.value) || 1.0)}
                className={`w-full border rounded-xl px-3 py-2 text-sm text-white focus:outline-none ${inputBorder(formData.SerumCreatinine > 1.3, 'focus:border-emerald-500')}`}
              />
              <span className="text-[10px] text-slate-500">Normal: 0.6–1.2 mg/dL</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">{t.hr}</label>
              <input
                type="number"
                min="40"
                max="190"
                value={formData.HeartRate}
                onChange={(e) => handleChange('HeartRate', parseInt(e.target.value) || 75)}
                className={`w-full border rounded-xl px-3 py-2 text-sm text-white focus:outline-none ${inputBorder(formData.HeartRate > 100, 'focus:border-emerald-500')}`}
              />
              <span className="text-[10px] text-slate-500">Normal: 60–100 bpm</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">{t.spo2}</label>
              <input
                type="number"
                min="70"
                max="100"
                value={formData.OxygenSaturation}
                onChange={(e) => handleChange('OxygenSaturation', parseInt(e.target.value) || 98)}
                className={`w-full border rounded-xl px-3 py-2 text-sm text-white focus:outline-none ${inputBorder(formData.OxygenSaturation < 95, 'focus:border-emerald-500')}`}
              />
              <span className="text-[10px] text-slate-500">Normal: 95–100%</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">{t.bmi}</label>
              <input
                type="number"
                step="0.1"
                min="10"
                max="65"
                value={formData.BMI}
                onChange={(e) => handleChange('BMI', parseFloat(e.target.value) || 24.0)}
                className={`w-full border rounded-xl px-3 py-2 text-sm text-white focus:outline-none ${inputBorder(formData.BMI >= 30, 'focus:border-emerald-500')}`}
              />
              <span className="text-[10px] text-slate-500">Normal: 18.5–24.9</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">{t.meds}</label>
              <input
                type="number"
                min="1"
                max="50"
                value={formData.NumMedications}
                onChange={(e) => handleChange('NumMedications', parseInt(e.target.value) || 4)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[10px] text-slate-500">Count of prescriptions</span>
            </div>
          </div>
        </div>

        {/* Section B: Patient & Hospitalization */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-sky-400 font-bold text-xs uppercase tracking-wider border-b border-slate-800 pb-3">
            <User className="w-4 h-4" /> {t.patientDetails}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">{t.patientName}</label>
              <input
                type="text"
                placeholder="Optional"
                value={formData.PatientName || ''}
                onChange={(e) => handleChange('PatientName', e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">{t.patientId}</label>
              <input
                type="text"
                placeholder="Optional"
                value={formData.PatientID || ''}
                onChange={(e) => handleChange('PatientID', e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">{t.age}</label>
              <input
                type="number"
                min="18"
                max="120"
                value={formData.Age}
                onChange={(e) => handleChange('Age', parseInt(e.target.value) || 18)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">{t.los}</label>
              <input
                type="number"
                min="1"
                max="60"
                value={formData.DaysInHospital}
                onChange={(e) => handleChange('DaysInHospital', parseInt(e.target.value) || 1)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">{t.diagnosis}</label>
              <select
                value={formData.PrimaryDiagnosis}
                onChange={(e) => handleChange('PrimaryDiagnosis', parseInt(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
              >
                <option value={0}>Cardiovascular Disease</option>
                <option value={1}>Respiratory (COPD / Pneumonia)</option>
                <option value={2}>Diabetes / Metabolic</option>
                <option value={3}>Renal (Kidney) Disease</option>
                <option value={4}>Other / General</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">{t.discharge}</label>
              <select
                value={formData.DischargeLocation}
                onChange={(e) => handleChange('DischargeLocation', parseInt(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
              >
                <option value={0}>Home</option>
                <option value={1}>Home Health Care</option>
                <option value={2}>Skilled Nursing Facility</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">{t.priorVisits}</label>
              <input
                type="number"
                min="0"
                max="25"
                value={formData.NumPriorVisits}
                onChange={(e) => handleChange('NumPriorVisits', parseInt(e.target.value) || 0)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">{t.edVisits}</label>
              <input
                type="number"
                min="0"
                max="25"
                value={formData.EmergencyVisits}
                onChange={(e) => handleChange('EmergencyVisits', parseInt(e.target.value) || 0)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>
        </div>

        {/* Section C: Smooth Collapsible Comorbidities & Symptoms */}
        <div className="glass-card rounded-2xl border border-slate-800 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowMoreDetails(!showMoreDetails)}
            className="smooth-btn w-full px-5 py-4 flex items-center justify-between text-left hover:bg-slate-800/30"
          >
            <div className="flex items-center gap-2.5">
              <Heart className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                {t.comorbidities}
              </span>
              {activeConditions.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[11px] font-medium border border-amber-500/20">
                  {activeConditions.join(' · ')}
                </span>
              )}
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                showMoreDetails ? 'rotate-180' : 'rotate-0'
              }`}
            />
          </button>

          <div
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              showMoreDetails ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <label className="flex items-center gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors duration-200">
                  <input
                    type="checkbox"
                    checked={formData.Diabetes === 1}
                    onChange={(e) => handleChange('Diabetes', e.target.checked ? 1 : 0)}
                    className="w-4 h-4 rounded accent-sky-500"
                  />
                  <span className="text-xs font-medium text-slate-200">{t.diabetes}</span>
                </label>

                <label className="flex items-center gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors duration-200">
                  <input
                    type="checkbox"
                    checked={formData.Hypertension === 1}
                    onChange={(e) => handleChange('Hypertension', e.target.checked ? 1 : 0)}
                    className="w-4 h-4 rounded accent-sky-500"
                  />
                  <span className="text-xs font-medium text-slate-200">{t.hypertension}</span>
                </label>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">{t.chestPain}</label>
                  <select
                    value={formData.ChestPain || 0}
                    onChange={(e) => handleChange('ChestPain', parseInt(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 transition-colors duration-200"
                  >
                    <option value={0}>None</option>
                    <option value={1}>Mild</option>
                    <option value={2}>Moderate</option>
                    <option value={3}>Severe</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">{t.sob}</label>
                  <select
                    value={formData.ShortnessOfBreath || 0}
                    onChange={(e) => handleChange('ShortnessOfBreath', parseInt(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 transition-colors duration-200"
                  >
                    <option value={0}>None</option>
                    <option value={1}>Mild</option>
                    <option value={2}>Moderate</option>
                    <option value={3}>Severe</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Bar — Sticky thumb-bar on mobile, inline on tablet/laptop */}
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#040711]/92 backdrop-blur-xl border-t border-cyan-500/20 px-3 py-3 shadow-[0_-10px_30px_rgba(0,0,0,0.75)] sm:static sm:bg-transparent sm:backdrop-blur-none sm:border-0 sm:p-0 sm:shadow-none flex flex-row items-center justify-between gap-2.5 sm:gap-3 pt-2 sm:pt-1">
          <button
            type="button"
            onClick={handleReset}
            className="smooth-btn min-h-[44px] flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" /> <span>{t.reset}</span>
          </button>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 flex-1 sm:flex-initial">
            {error && (
              <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-xl text-center">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="neon-glow-btn min-h-[44px] w-full sm:w-auto flex items-center justify-center gap-2 px-5 sm:px-7 py-3 rounded-xl sm:rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 font-black text-xs sm:text-sm tracking-tight disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-slate-950" /> {t.running}
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 text-slate-950 fill-slate-950" /> {t.calculate}
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* STEP 3: Prediction Results */}
      <div ref={resultsRef}>
        {currentPrediction && (
          <RiskResults prediction={currentPrediction} patientData={currentPatientData || formData} t={t} />
        )}
      </div>
    </div>
  );
}
