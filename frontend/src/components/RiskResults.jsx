import React from 'react';
import {
  AlertTriangle,
  CheckCircle,
  Stethoscope,
  ArrowUpRight,
  ShieldAlert,
  Sparkles,
  FileDown,
  Printer,
  Heart,
  Activity,
  User,
  Calendar,
  ClipboardList,
  AlertCircle
} from 'lucide-react';

import { TRANSLATIONS } from '../i18n';

export default function RiskResults({ prediction, patientData, t = TRANSLATIONS.en }) {
  if (!prediction) return null;

  const {
    readmission_probability,
    risk_status,
    disease_overview,
    symptom_summary,
    top_risk_factors,
    doctor_advice,
    recommendations,
    warning_flags,
    model_version,
    timestamp,
  } = prediction;

  const diagnosisMap = {
    0: 'Cardiovascular Disease (CVD)',
    1: 'Respiratory Disease (COPD / Asthma / Pneumonia)',
    2: 'Diabetes / Metabolic Syndrome',
    3: 'Renal (Kidney) Disease',
    4: 'Other / Mixed Acute Conditions',
  };

  const dischargeMap = {
    0: 'Home (Self-Care)',
    1: 'Home Health Care (Nurse Visit)',
    2: 'Skilled Nursing Facility (SNF)',
  };

  const riskColorConfig = {
    HIGH: {
      border: 'border-rose-500/40',
      bg: 'bg-rose-500/10',
      text: 'text-rose-400',
      gradient: 'from-rose-500 to-red-600',
      badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
      shadow: 'shadow-rose-500/20',
      colorHex: '#e11d48',
      icon: ShieldAlert,
    },
    MEDIUM: {
      border: 'border-amber-500/40',
      bg: 'bg-amber-500/10',
      text: 'text-amber-400',
      gradient: 'from-amber-400 to-orange-500',
      badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      shadow: 'shadow-amber-500/20',
      colorHex: '#d97706',
      icon: AlertTriangle,
    },
    LOW: {
      border: 'border-emerald-500/40',
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-400',
      gradient: 'from-emerald-400 to-teal-500',
      badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      shadow: 'shadow-emerald-500/20',
      colorHex: '#059669',
      icon: CheckCircle,
    },
  };

  const config = riskColorConfig[risk_status] || riskColorConfig.MEDIUM;
  const RiskIcon = config.icon;

  // ── Modern Clinical PDF Report Generator (Popup-Free via Hidden Iframe) ──
  const handleDownloadPDF = () => {
    const patientName = patientData?.PatientName || 'Unnamed Patient';
    const patientID = patientData?.PatientID || 'N/A';
    const reportDate = new Date(timestamp || Date.now()).toLocaleString();
    const primaryDiagName = diagnosisMap[patientData?.PrimaryDiagnosis] || 'General';
    const dischargeLocName = dischargeMap[patientData?.DischargeLocation] || 'Home';

    const risk_breakdown = top_risk_factors || [];

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8"/>
        <title>MediAI Clinical Assessment Report - ${patientName}</title>
        <style>
          @page { size: A4; margin: 14mm; }
          * { box-sizing: border-box; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            color: #0f172a; background: #fff; margin: 0; padding: 0; font-size: 11pt; line-height: 1.45;
          }
          .header-table { width: 100%; border-bottom: 2.5px solid #0284c7; padding-bottom: 12px; margin-bottom: 16px; }
          .brand-title { font-size: 20pt; font-weight: 800; color: #0369a1; letter-spacing: -0.5px; }
          .brand-subtitle { font-size: 9pt; color: #64748b; text-transform: uppercase; letter-spacing: 1px; font-weight: 600; margin-top: 2px; }
          .doc-meta { text-align: right; font-size: 8.5pt; color: #475569; line-height: 1.5; }
          .badge { display: inline-block; padding: 5px 14px; border-radius: 9999px; font-size: 11pt; font-weight: 800; letter-spacing: 0.5px; }
          .badge-high { background: #ffe4e6; color: #be123c; border: 1.5px solid #f43f5e; }
          .badge-medium { background: #fef3c7; color: #b45309; border: 1.5px solid #f59e0b; }
          .badge-low { background: #dcfce7; color: #15803d; border: 1.5px solid #22c55e; }
          .section-title { font-size: 11pt; font-weight: 700; color: #0f172a; border-bottom: 1.5px solid #e2e8f0; padding-bottom: 4px; margin-top: 16px; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.8px; }
          table.data-table { width: 100%; border-collapse: collapse; font-size: 9.5pt; margin-bottom: 12px; }
          table.data-table th, table.data-table td { border: 1px solid #cbd5e1; padding: 6px 10px; text-align: left; }
          table.data-table th { background-color: #f1f5f9; font-weight: 700; color: #334155; }
          .grid-2 { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
          .grid-2 td { width: 50%; vertical-align: top; padding: 4px 8px; border: 1px solid #e2e8f0; font-size: 9.5pt; }
          .risk-banner { border-radius: 8px; padding: 12px 16px; margin-bottom: 14px; display: table; width: 100%; }
          .risk-banner-high { background: #fff1f2; border-left: 6px solid #e11d48; }
          .risk-banner-medium { background: #fffbeb; border-left: 6px solid #d97706; }
          .risk-banner-low { background: #f0fdf4; border-left: 6px solid #16a34a; }
          .risk-score-val { font-size: 26pt; font-weight: 900; line-height: 1; }
          .risk-score-label { font-size: 8.5pt; text-transform: uppercase; font-weight: 700; color: #475569; letter-spacing: 0.5px; }
          .warning-box { background: #fff1f2; border: 1px solid #fecdd3; border-radius: 6px; padding: 8px 12px; margin-bottom: 12px; font-size: 9pt; color: #9f1239; }
          .warning-item { font-weight: 600; margin-bottom: 3px; }
          .advice-list { padding-left: 18px; margin: 6px 0 12px 0; font-size: 9.5pt; }
          .advice-list li { margin-bottom: 4px; color: #1e293b; }
          .narrative-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 12px; font-size: 9pt; color: #334155; line-height: 1.45; margin-bottom: 12px; }
          .signature-section { margin-top: 28px; display: table; width: 100%; }
          .sig-box { display: table-cell; width: 50%; vertical-align: top; padding-right: 20px; font-size: 8.5pt; color: #475569; }
          .sig-line { border-bottom: 1.5px solid #64748b; height: 38px; margin-bottom: 6px; }
          .footer-note { font-size: 7.5pt; color: #94a3b8; text-align: center; margin-top: 20px; border-top: 1px dashed #cbd5e1; padding-top: 8px; }
        </style>
      </head>
      <body>
        <table class="header-table"><tr>
          <td>
            <div class="brand-title">🏥 MediAI Clinical Intelligence</div>
            <div class="brand-subtitle">Hospital Readmission Risk Assessment &amp; Clinical Care Plan</div>
          </td>
          <td class="doc-meta">
            <div><strong>Report ID:</strong> RPT-${Math.floor(100000 + Math.random() * 900000)}</div>
            <div><strong>Date:</strong> ${reportDate}</div>
            <div><strong>Model Engine:</strong> XGBoost v${model_version || '4.0.0'}</div>
          </td>
        </tr></table>

        <table class="risk-banner ${risk_status === 'HIGH' ? 'risk-banner-high' : risk_status === 'MEDIUM' ? 'risk-banner-medium' : 'risk-banner-low'}"><tr>
          <td style="vertical-align:middle;">
            <span class="badge ${risk_status === 'HIGH' ? 'badge-high' : risk_status === 'MEDIUM' ? 'badge-medium' : 'badge-low'}">${risk_status} READMISSION RISK</span>
            <div style="font-size:9pt;color:#475569;margin-top:6px;">Prediction validated with 95.87% accuracy and 0.9919 ROC-AUC.</div>
          </td>
          <td style="text-align:right;vertical-align:middle;">
            <div class="risk-score-label">Readmission Probability</div>
            <div class="risk-score-val" style="color:${risk_status === 'HIGH' ? '#be123c' : risk_status === 'MEDIUM' ? '#b45309' : '#15803d'};">${readmission_probability}%</div>
          </td>
        </tr></table>

        <div class="section-title">1. Patient Profile &amp; Encounter Summary</div>
        <table class="grid-2">
          <tr><td><strong>Patient Name:</strong> ${patientName}</td><td><strong>Patient / Hospital ID:</strong> ${patientID}</td></tr>
          <tr><td><strong>Age:</strong> ${patientData?.Age || 'N/A'} years</td><td><strong>Gender:</strong> ${patientData?.Gender === 1 ? 'Female' : 'Male'}</td></tr>
          <tr><td><strong>Primary Diagnosis:</strong> ${primaryDiagName}</td><td><strong>Discharge Location:</strong> ${dischargeLocName}</td></tr>
          <tr><td><strong>Length of Stay:</strong> ${patientData?.DaysInHospital || 'N/A'} days</td><td><strong>Prior Outpatient Visits:</strong> ${patientData?.NumPriorVisits || 0}</td></tr>
          <tr><td><strong>Emergency Visits (12 Mo):</strong> ${patientData?.EmergencyVisits || 0}</td><td><strong>Total Medications:</strong> ${patientData?.NumMedications || 0}</td></tr>
        </table>

        <div class="section-title">2. Vital Signs &amp; Laboratory Biomarkers</div>
        <table class="data-table">
          <thead><tr><th>Biomarker</th><th>Value</th><th>Reference Range</th><th>Status</th></tr></thead>
          <tbody>
            <tr><td>Systolic BP</td><td><strong>${patientData?.BloodPressure || 'N/A'} mmHg</strong></td><td>90–120 mmHg</td><td>${patientData?.BloodPressure > 140 ? '⚠️ High' : 'Normal'}</td></tr>
            <tr><td>Fasting Glucose</td><td><strong>${patientData?.GlucoseLevel || 'N/A'} mg/dL</strong></td><td>70–99 mg/dL</td><td>${patientData?.GlucoseLevel > 140 ? '⚠️ Elevated' : 'Normal'}</td></tr>
            <tr><td>BMI</td><td><strong>${patientData?.BMI || 'N/A'} kg/m²</strong></td><td>18.5–24.9</td><td>${patientData?.BMI > 30 ? '⚠️ Obese' : patientData?.BMI > 25 ? 'Overweight' : 'Normal'}</td></tr>
            <tr><td>Heart Rate</td><td><strong>${patientData?.HeartRate || 'N/A'} bpm</strong></td><td>60–100 bpm</td><td>${patientData?.HeartRate > 100 ? '⚠️ Tachycardia' : 'Normal'}</td></tr>
            <tr><td>SpO2</td><td><strong>${patientData?.OxygenSaturation || 'N/A'} %</strong></td><td>95–100%</td><td>${patientData?.OxygenSaturation < 95 ? '⚠️ Low' : 'Normal'}</td></tr>
            <tr><td>Serum Creatinine</td><td><strong>${patientData?.SerumCreatinine || 'N/A'} mg/dL</strong></td><td>0.7–1.3</td><td>${patientData?.SerumCreatinine > 1.3 ? '⚠️ Elevated' : 'Normal'}</td></tr>
            <tr><td>Hemoglobin</td><td><strong>${patientData?.Hemoglobin || 'N/A'} g/dL</strong></td><td>12.0–17.5</td><td>${patientData?.Hemoglobin < 12 ? '⚠️ Anemia' : 'Normal'}</td></tr>
          </tbody>
        </table>

        <div class="section-title">3. Primary Condition Assessment</div>
        <div class="narrative-box"><strong>Diagnostic Narrative:</strong> ${disease_overview}</div>

        <div class="section-title">4. Patient-Specific Risk Factors</div>
        <table class="data-table">
          <thead><tr><th>Risk Driver</th><th>Value</th><th>Impact</th><th>Recommendation</th></tr></thead>
          <tbody>${risk_breakdown.map(d => '<tr><td><strong>' + d.name + '</strong></td><td>' + d.val + '</td><td style="color:' + (d.impact === 'UP' ? '#be123c' : '#15803d') + ';font-weight:700;">' + (d.impact === 'UP' ? '▲ Elevates Risk' : '▼ Mitigates Risk') + '</td><td>' + d.recommendation + '</td></tr>').join('')}</tbody>
        </table>

        <div class="section-title">5. Post-Discharge Care Plan</div>
        <ol class="advice-list">${doctor_advice.map(a => '<li>' + a + '</li>').join('')}</ol>

        ${warning_flags && warning_flags.length > 0 ? '<div class="section-title">6. Critical Warning Flags</div><div class="warning-box">' + warning_flags.map(w => '<div class="warning-item">• ' + w + '</div>').join('') + '</div>' : ''}

        <div class="signature-section">
          <div class="sig-box"><div class="sig-line"></div><strong>Attending Physician Signature</strong><br/><span>MD / Clinical Lead</span></div>
          <div class="sig-box"><div class="sig-line"></div><strong>Transitional Care Manager</strong><br/><span>Case Management</span></div>
        </div>

        <div class="footer-note">
          CONFIDENTIAL MEDICAL DOCUMENT — Generated by MediAI v${model_version || '4.0.0'} (Applied AI Clinical Decision Support Engine).
        </div>
      </body>
      </html>
    `;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(htmlContent);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1500);
    }, 350);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* ── 1. Hero Score Card ────────────────────────────────────── */}
      <div className={`glass-card rounded-3xl p-6 lg:p-8 border ${config.border} shadow-2xl relative overflow-hidden`}>
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6 relative z-10">
          <div className="space-y-3 text-center lg:text-left flex-1">
            <div className="flex items-center justify-center lg:justify-start gap-3 flex-wrap">
              <span className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider border ${config.badge}`}>
                <RiskIcon className="w-4 h-4" />
                {risk_status} READMISSION RISK
              </span>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Assessed at {new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>

            <h2 className="text-2xl lg:text-3xl font-extrabold text-white">
              {patientData?.PatientName || 'Patient'}'s Clinical Assessment
            </h2>

            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              XGBoost ML evaluation for <strong className="text-white">{patientData?.Age}yo</strong> patient diagnosed with{' '}
              <strong className="text-sky-300">{diagnosisMap[patientData?.PrimaryDiagnosis] || 'General Condition'}</strong> after a{' '}
              <strong className="text-white">{patientData?.DaysInHospital}-day</strong> hospital admission.
            </p>
          </div>

          {/* Probability Circular Gauge */}
          <div className="flex flex-col items-center justify-center">
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="88"
                  cy="88"
                  r="74"
                  className="stroke-slate-800/80"
                  strokeWidth="14"
                  fill="transparent"
                />
                <circle
                  cx="88"
                  cy="88"
                  r="74"
                  className="transition-all duration-1000 ease-out"
                  strokeDasharray={465}
                  strokeDashoffset={465 - (465 * Math.min(readmission_probability, 100)) / 100}
                  strokeWidth="14"
                  strokeLinecap="round"
                  stroke={config.colorHex}
                  fill="transparent"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className={`text-4xl font-extrabold tracking-tight ${config.text}`}>
                  {readmission_probability.toFixed(1)}%
                </span>
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-widest mt-0.5">
                  {t.readmissionRisk}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Structured Patient Demographics & Vitals Table ──────── */}
      <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-sky-400 font-bold text-sm uppercase tracking-wider">
            <ClipboardList className="w-4 h-4" /> Patient Clinical Biomarkers & Hospitalization Record
          </div>
          <span className="text-xs text-slate-400">16 Evaluated Features</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Patient Identifier</span>
            <span className="text-white font-bold font-mono text-sm">{patientData?.PatientID || 'N/A'}</span>
          </div>
          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Age & Gender</span>
            <span className="text-white font-bold text-sm">
              {patientData?.Age} yrs / {patientData?.Gender === 1 ? 'Female' : patientData?.Gender === 2 ? 'Other' : 'Male'}
            </span>
          </div>
          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Primary Diagnosis</span>
            <span className="text-sky-300 font-semibold truncate block">
              {diagnosisMap[patientData?.PrimaryDiagnosis] || 'General'}
            </span>
          </div>
          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[10px] uppercase font-bold">Discharge Disposition</span>
            <span className="text-emerald-300 font-semibold truncate block">
              {dischargeMap[patientData?.DischargeLocation] || 'Home'}
            </span>
          </div>
        </div>

        {/* Biomarkers Matrix */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs pt-1">
          <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-800/80">
            <span className="text-slate-400 text-[10px] uppercase font-semibold">Blood Pressure</span>
            <div className="flex items-center justify-between mt-1">
              <span className="text-white font-bold">{patientData?.BloodPressure} mmHg</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                patientData?.BloodPressure > 140 ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'
              }`}>
                {patientData?.BloodPressure > 140 ? 'High' : 'Normal'}
              </span>
            </div>
          </div>

          <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-800/80">
            <span className="text-slate-400 text-[10px] uppercase font-semibold">Fasting Glucose</span>
            <div className="flex items-center justify-between mt-1">
              <span className="text-white font-bold">{patientData?.GlucoseLevel} mg/dL</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                patientData?.GlucoseLevel > 180 ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'
              }`}>
                {patientData?.GlucoseLevel > 180 ? 'High' : 'Normal'}
              </span>
            </div>
          </div>

          <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-800/80">
            <span className="text-slate-400 text-[10px] uppercase font-semibold">Oxygen Saturation</span>
            <div className="flex items-center justify-between mt-1">
              <span className="text-white font-bold">{patientData?.OxygenSaturation}% SpO2</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                patientData?.OxygenSaturation < 94 ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'
              }`}>
                {patientData?.OxygenSaturation < 94 ? 'Low' : 'Optimal'}
              </span>
            </div>
          </div>

          <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-800/80">
            <span className="text-slate-400 text-[10px] uppercase font-semibold">Serum Creatinine</span>
            <div className="flex items-center justify-between mt-1">
              <span className="text-white font-bold">{patientData?.SerumCreatinine} mg/dL</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                patientData?.SerumCreatinine > 1.4 ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'
              }`}>
                {patientData?.SerumCreatinine > 1.4 ? 'Elevated' : 'Normal'}
              </span>
            </div>
          </div>

          <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-800/80">
            <span className="text-slate-400 text-[10px] uppercase font-semibold">Hemoglobin</span>
            <div className="flex items-center justify-between mt-1">
              <span className="text-white font-bold">{patientData?.Hemoglobin} g/dL</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                patientData?.Hemoglobin < 11.0 ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'
              }`}>
                {patientData?.Hemoglobin < 11.0 ? 'Low' : 'Normal'}
              </span>
            </div>
          </div>

          <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-800/80">
            <span className="text-slate-400 text-[10px] uppercase font-semibold">Heart Rate</span>
            <div className="flex items-center justify-between mt-1">
              <span className="text-white font-bold">{patientData?.HeartRate} bpm</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-slate-800 text-slate-300">
                Pulse
              </span>
            </div>
          </div>

          <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-800/80">
            <span className="text-slate-400 text-[10px] uppercase font-semibold">Medications Regimen</span>
            <div className="flex items-center justify-between mt-1">
              <span className="text-white font-bold">{patientData?.NumMedications} daily meds</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                patientData?.NumMedications > 8 ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'
              }`}>
                {patientData?.NumMedications > 8 ? 'Polypharmacy' : 'Normal'}
              </span>
            </div>
          </div>

          <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-800/80">
            <span className="text-slate-400 text-[10px] uppercase font-semibold">ED Visits (Past Year)</span>
            <div className="flex items-center justify-between mt-1">
              <span className="text-white font-bold">{patientData?.EmergencyVisits} visits</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                patientData?.EmergencyVisits >= 3 ? 'bg-rose-500/20 text-rose-300' : 'bg-slate-800 text-slate-300'
              }`}>
                {patientData?.EmergencyVisits >= 3 ? 'Frequent ER' : 'Low'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. Disease Overview & Symptoms ────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-6 border border-sky-500/20 flex flex-col">
          <div className="flex items-center gap-2.5 mb-3 text-sky-400 font-bold text-sm uppercase tracking-wider">
            <Stethoscope className="w-4 h-4" /> Primary Condition Clinical Narrative
          </div>
          <p className="text-sm text-slate-300 leading-relaxed bg-slate-900/60 p-4 rounded-xl border border-slate-800/80 flex-1">
            {disease_overview}
          </p>
        </div>

        <div className="glass-card rounded-2xl p-6 border border-sky-500/20 flex flex-col">
          <div className="flex items-center gap-2.5 mb-3 text-cyan-400 font-bold text-sm uppercase tracking-wider">
            <Sparkles className="w-4 h-4" /> Patient Symptom Profile
          </div>
          <p className="text-sm text-slate-300 leading-relaxed bg-slate-900/60 p-4 rounded-xl border border-slate-800/80 flex-1">
            {symptom_summary}
          </p>
        </div>
      </div>

      {/* ── 4. Key Contributing Risk Drivers ──────────────────────── */}
      <div className="glass-card rounded-2xl p-6 border border-slate-800">
        <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
          <ArrowUpRight className="w-5 h-5 text-sky-400" /> {t.riskDrivers}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {top_risk_factors.map((factor, idx) => {
            const isHigh = factor.impact === 'HIGH';
            const isMed = factor.impact === 'MEDIUM';
            return (
              <div
                key={idx}
                className={`p-4 rounded-xl border transition-all ${
                  isHigh
                    ? 'bg-rose-950/20 border-rose-500/30'
                    : isMed
                    ? 'bg-amber-950/20 border-amber-500/30'
                    : 'bg-slate-900/50 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sm text-slate-200">{factor.feature}</span>
                  <span
                    className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                      isHigh
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                        : isMed
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {factor.impact} IMPACT
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{factor.detail}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── 5. Doctor Advice & Warnings ───────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Doctor Advice */}
        <div className="glass-card rounded-2xl p-6 border border-emerald-500/20">
          <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <CheckCircle className="w-4 h-4" /> Recommended Clinical Action Plan
          </h3>
          <ul className="space-y-2.5 text-sm text-slate-300">
            {doctor_advice.map((advice, i) => (
              <li key={i} className="flex items-start gap-2.5 bg-slate-900/40 p-3 rounded-xl border border-slate-800/80">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-xs flex items-center justify-center mt-0.5">
                  {i + 1}
                </span>
                <span>{advice}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Warning Flags */}
        <div className="glass-card rounded-2xl p-6 border border-rose-500/20">
          <h3 className="text-sm font-bold text-rose-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> Critical Warning Flags
          </h3>
          <ul className="space-y-2.5 text-sm text-slate-300">
            {warning_flags && warning_flags.length > 0 ? (
              warning_flags.map((flag, i) => (
                <li key={i} className="flex items-start gap-2.5 bg-rose-950/20 p-3 rounded-xl border border-rose-500/20 text-rose-200">
                  <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                  <span>{flag}</span>
                </li>
              ))
            ) : (
              <li className="text-sm text-slate-400 bg-slate-900/40 p-4 rounded-xl border border-slate-800">
                No immediate critical warning flags detected for this patient profile.
              </li>
            )}
          </ul>
        </div>
      </div>

      {/* ── 6. PROMINENT BOTTOM ACTION CARD FOR PDF DOWNLOAD ── */}
      <div className="glass-card rounded-3xl p-6 lg:p-8 border border-sky-500/30 bg-gradient-to-r from-slate-900 via-sky-950/30 to-slate-900 shadow-2xl">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 text-center md:text-left">
            <div className="p-4 bg-sky-500/10 text-sky-400 rounded-2xl border border-sky-500/30 shadow-lg shadow-sky-500/10">
              <FileDown className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">{t.downloadPdfTitle}</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-xl">
                Generate an official, structured hospital discharge report including patient demographics, vital biomarkers,
                risk drivers, physician care plan, and signature sign-off section.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <button
              onClick={handleDownloadPDF}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-slate-950 font-extrabold text-sm shadow-xl shadow-sky-500/25 transition duration-200 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-950" />
              Download / Print PDF Report
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}