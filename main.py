"""
main.py — MediAI FastAPI Backend v4.0 (Full Clinical Intelligence + SQLite History)
-----------------------------------------------------------------------------------
RESTful API for 30-Day Hospital Readmission Risk Prediction with local SQLite database.

Endpoints:
  GET  /health         → Health-check endpoint.
  POST /predict        → Single patient full clinical assessment + auto-saves to DB.
  POST /predict-batch  → Array batch prediction processing.
  GET  /history        → Retrieve historical patient records from SQLite.
"""

import io
import csv
import os
import sqlite3
import logging
from datetime import datetime
from typing import List, Optional

import numpy as np
import pandas as pd
import joblib

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("MediAI")

MODEL_PATH  = "readmission_model.pkl"
SCALER_PATH = "scaler.pkl"
DB_PATH     = "patients_history.db"
MODEL_VERSION = "4.0.0"

FEATURE_ORDER = [
    "Age", "BloodPressure", "GlucoseLevel", "BMI",
    "DaysInHospital", "NumPriorVisits", "Diabetes",
    "HeartRate", "OxygenSaturation", "Hypertension",
    "NumMedications", "EmergencyVisits", "SerumCreatinine",
    "Hemoglobin", "PrimaryDiagnosis", "DischargeLocation",
]

if not os.path.exists(MODEL_PATH) or not os.path.exists(SCALER_PATH):
    raise RuntimeError("Model or Scaler not found. Run 'python train_model.py' first.")

model  = joblib.load(MODEL_PATH)
scaler = joblib.load(SCALER_PATH)
logger.info("✅  16-Feature Model and Scaler loaded successfully.")

# ─────────────────────────────────────────────────────────────────────────────
# SQLITE DATABASE INITIALIZATION
# ─────────────────────────────────────────────────────────────────────────────
def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS patient_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_name TEXT,
            patient_id TEXT,
            age INTEGER,
            gender INTEGER,
            primary_diagnosis INTEGER,
            risk_status TEXT,
            readmission_probability REAL,
            timestamp TEXT
        )
    """)
    conn.commit()
    conn.close()

init_db()

app = FastAPI(
    title="MediAI — Patient Readmission Risk API v4.0",
    description="Full clinical intelligence engine with SQLite history logging.",
    version=MODEL_VERSION,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─────────────────────────────────────────────────────────────────────────────
# PYDANTIC SCHEMAS
# ─────────────────────────────────────────────────────────────────────────────

class PatientData(BaseModel):
    PatientName: Optional[str] = Field(None, description="Patient full name", example="Ramesh Patel")
    PatientID: Optional[str]   = Field(None, description="Hospital/patient ID", example="MH-2024-00142")
    Gender: Optional[int]      = Field(None, ge=0, le=2, description="0=Male, 1=Female, 2=Other", example=0)
    WardType: Optional[int]    = Field(None, ge=0, le=2, description="0=General, 1=ICU, 2=Private", example=0)

    Age: int                  = Field(..., ge=18, le=120, description="Patient age", example=65)
    BloodPressure: int        = Field(..., ge=60, le=220, description="Systolic BP (mmHg)", example=140)
    GlucoseLevel: int         = Field(..., ge=50, le=450, description="Fasting glucose (mg/dL)", example=180)
    BMI: float                = Field(..., ge=10.0, le=65.0, description="Body Mass Index", example=31.2)
    DaysInHospital: int       = Field(..., ge=1, le=60, description="Length of stay (days)", example=9)
    NumPriorVisits: int       = Field(..., ge=0, le=25, description="Prior outpatient visits", example=4)
    Diabetes: int             = Field(..., ge=0, le=1, description="0=No, 1=Yes", example=1)
    HeartRate: int            = Field(..., ge=40, le=190, description="Heart rate (bpm)", example=88)
    OxygenSaturation: int     = Field(..., ge=70, le=100, description="SpO2 %", example=94)
    Hypertension: int         = Field(..., ge=0, le=1, description="0=No, 1=Yes", example=1)
    NumMedications: int       = Field(..., ge=1, le=50, description="Medications count", example=12)
    EmergencyVisits: int      = Field(..., ge=0, le=25, description="Emergency dept visits", example=3)
    SerumCreatinine: float    = Field(..., ge=0.4, le=10.0, description="Serum Creatinine (mg/dL)", example=1.8)
    Hemoglobin: float         = Field(..., ge=5.0, le=20.0, description="Hemoglobin (g/dL)", example=10.5)
    PrimaryDiagnosis: int     = Field(..., ge=0, le=4, description="0:Cardio, 1:Resp, 2:Diab, 3:Renal, 4:Other", example=0)
    DischargeLocation: int    = Field(..., ge=0, le=2, description="0:Home, 1:Home Health, 2:SNF", example=1)

    SmokingStatus: Optional[int]    = Field(None, ge=0, le=2, example=1)
    AlcoholUse: Optional[int]       = Field(None, ge=0, le=2, example=0)
    PhysicalActivity: Optional[int] = Field(None, ge=0, le=2, example=0)
    DietQuality: Optional[int]      = Field(None, ge=0, le=2, example=1)
    StressLevel: Optional[int]      = Field(None, ge=0, le=2, example=2)

    HeartDisease: Optional[int]     = Field(None, ge=0, le=1, example=0)
    KidneyDisease: Optional[int]    = Field(None, ge=0, le=1, example=0)
    COPD: Optional[int]             = Field(None, ge=0, le=1, example=0)
    ChronicPain: Optional[int]      = Field(None, ge=0, le=1, example=0)
    Depression: Optional[int]       = Field(None, ge=0, le=1, example=0)
    Obesity: Optional[int]          = Field(None, ge=0, le=1, example=1)

    ChestPain: Optional[int]        = Field(None, ge=0, le=3, example=0)
    ShortnessOfBreath: Optional[int]= Field(None, ge=0, le=3, example=1)
    Fatigue: Optional[int]          = Field(None, ge=0, le=3, example=2)
    Swelling: Optional[int]         = Field(None, ge=0, le=3, example=1)
    Dizziness: Optional[int]        = Field(None, ge=0, le=2, example=0)
    Nausea: Optional[int]           = Field(None, ge=0, le=2, example=0)
    Fever: Optional[float]          = Field(None, ge=35.0, le=42.0, example=37.0)
    PainScore: Optional[int]        = Field(None, ge=0, le=10, example=3)

    CholesterolTotal: Optional[float] = Field(None, ge=100.0, le=400.0, example=210.0)
    SodiumLevel: Optional[float]      = Field(None, ge=120.0, le=160.0, example=138.0)
    PotassiumLevel: Optional[float]   = Field(None, ge=2.5, le=7.0, example=4.0)
    WBC: Optional[float]              = Field(None, ge=1.0, le=30.0, example=7.5)
    LDL: Optional[float]              = Field(None, ge=50.0, le=300.0, example=130.0)
    HbA1c: Optional[float]            = Field(None, ge=4.0, le=15.0, example=7.2)

    @field_validator("Diabetes", "Hypertension")
    @classmethod
    def must_be_binary(cls, v: int) -> int:
        if v not in (0, 1):
            raise ValueError("Binary flag must be 0 or 1.")
        return v


class RiskFactorContribution(BaseModel):
    feature: str
    impact: str  # "HIGH", "MEDIUM", "LOW"
    detail: str


class PredictionResponse(BaseModel):
    readmission_probability: float
    risk_status: str
    disease_overview: str
    symptom_summary: str
    top_risk_factors: List[RiskFactorContribution]
    doctor_advice: List[str]
    recommendations: List[str]
    warning_flags: List[str]
    model_version: str
    timestamp: str


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    model_version: str
    timestamp: str


# ─────────────────────────────────────────────────────────────────────────────
# HELPER FUNCTIONS
# ─────────────────────────────────────────────────────────────────────────────

def classify_risk(probability: float) -> str:
    if probability >= 65.0:
        return "HIGH"
    elif probability >= 35.0:
        return "MEDIUM"
    else:
        return "LOW"


DIAGNOSIS_OVERVIEW = {
    0: (
        "Cardiovascular Disease (CVD)",
        "The patient's primary condition involves the heart and blood vessels. CVD includes coronary artery disease, "
        "heart failure, arrhythmias, and stroke. Risk factors include hypertension, high cholesterol, diabetes, and smoking. "
        "Without proper management, CVD is a leading cause of 30-day readmission due to acute decompensation, fluid overload, "
        "or arrhythmic events. Structured follow-up, medication adherence, and lifestyle modification are critical pillars of care.",
        "❤️"
    ),
    1: (
        "Respiratory Disease",
        "The patient presents with a primary respiratory diagnosis which may include COPD exacerbation, pneumonia, asthma, "
        "or pulmonary embolism. Respiratory conditions frequently lead to readmission due to incomplete recovery, inadequate "
        "antibiotic coverage, poor inhaler technique, or environmental triggers at home. Oxygen therapy compliance and "
        "pulmonology follow-up significantly reduce re-hospitalization rates.",
        "🫁"
    ),
    2: (
        "Diabetes / Metabolic Syndrome",
        "The patient has a primary metabolic condition involving impaired glucose regulation. Uncontrolled blood sugar leads to "
        "systemic organ damage affecting kidneys, eyes, nerves, and cardiovascular systems. Readmission risks are highest when "
        "HbA1c is >8%, glucose >250 mg/dL, or insulin regimen changes were made during hospitalization. Endocrinology referral "
        "and diabetes self-management education (DSME) are essential post-discharge priorities.",
        "🩸"
    ),
    3: (
        "Renal (Kidney) Disease",
        "The patient's primary diagnosis relates to kidney dysfunction or chronic kidney disease (CKD). Renal failure can "
        "rapidly progress during hospitalizations due to nephrotoxic medications, contrast agents, or systemic infection. "
        "Elevated creatinine (>1.4) and abnormal electrolytes are key markers for post-discharge deterioration. Nephrology "
        "consultation, dietary restriction (low-potassium/low-sodium diet), and fluid management are critical interventions.",
        "🔬"
    ),
    4: (
        "Other / Mixed Conditions",
        "The patient has a primary diagnosis that spans neurological, musculoskeletal, oncological, or infectious categories. "
        "These mixed presentations often require multidisciplinary care coordination. Readmission risk in this group is driven "
        "by unresolved acute conditions, social determinants of health (housing instability, medication affordability), and "
        "lack of coordinated specialist follow-up after discharge.",
        "🏥"
    ),
}


def build_symptom_summary(patient: PatientData) -> str:
    symptoms = []
    sev_map = {0: "none", 1: "mild", 2: "moderate", 3: "severe"}
    freq_map = {0: "no", 1: "occasional", 2: "frequent"}

    if patient.ChestPain and patient.ChestPain > 0:
        symptoms.append(f"{sev_map.get(patient.ChestPain, 'some')} chest pain")
    if patient.ShortnessOfBreath and patient.ShortnessOfBreath > 0:
        symptoms.append(f"{sev_map.get(patient.ShortnessOfBreath, 'some')} shortness of breath")
    if patient.Fatigue and patient.Fatigue > 0:
        symptoms.append(f"{sev_map.get(patient.Fatigue, 'some')} fatigue")
    if patient.Swelling and patient.Swelling > 0:
        symptoms.append(f"{sev_map.get(patient.Swelling, 'some')} peripheral swelling")
    if patient.Dizziness and patient.Dizziness > 0:
        symptoms.append(f"{freq_map.get(patient.Dizziness, 'some')} dizziness")
    if patient.Nausea and patient.Nausea > 0:
        symptoms.append(f"{'mild' if patient.Nausea == 1 else 'severe'} nausea")
    if patient.Fever and patient.Fever > 37.5:
        symptoms.append(f"fever ({patient.Fever:.1f}°C)")
    if patient.PainScore and patient.PainScore > 0:
        symptoms.append(f"pain score {patient.PainScore}/10")

    if not symptoms:
        return "No significant symptoms reported by the patient at time of assessment."
    return "Patient currently reports: " + ", ".join(symptoms) + "."


def compute_patient_risk_factors(patient: PatientData) -> List[RiskFactorContribution]:
    factors = []
    if patient.SerumCreatinine > 1.8:
        factors.append(RiskFactorContribution(feature="Serum Creatinine", impact="HIGH", detail=f"{patient.SerumCreatinine} mg/dL (Elevated renal biomarker)"))
    if patient.OxygenSaturation < 92:
        factors.append(RiskFactorContribution(feature="Oxygen Saturation", impact="HIGH", detail=f"{patient.OxygenSaturation}% SpO2 (Hypoxia risk)"))
    if patient.EmergencyVisits >= 3:
        factors.append(RiskFactorContribution(feature="Emergency Dept Visits", impact="HIGH", detail=f"{patient.EmergencyVisits} visits in past year (Frequent ER use)"))
    if patient.GlucoseLevel > 200:
        factors.append(RiskFactorContribution(feature="Glucose Level", impact="HIGH", detail=f"{patient.GlucoseLevel} mg/dL (Uncontrolled hyperglycemia)"))
    if patient.Hemoglobin < 9.5:
        factors.append(RiskFactorContribution(feature="Hemoglobin", impact="MEDIUM", detail=f"{patient.Hemoglobin} g/dL (Moderate to severe anemia)"))
    if patient.DaysInHospital > 10:
        factors.append(RiskFactorContribution(feature="Length of Stay", impact="MEDIUM", detail=f"{patient.DaysInHospital} days in hospital (Extended stay)"))
    if patient.BloodPressure > 160:
        factors.append(RiskFactorContribution(feature="Systolic BP", impact="MEDIUM", detail=f"{patient.BloodPressure} mmHg (Stage 2 Hypertension)"))
    if patient.Age >= 75:
        factors.append(RiskFactorContribution(feature="Age Factor", impact="MEDIUM", detail=f"{patient.Age} years (Geriatric vulnerability)"))

    if not factors:
        factors.append(RiskFactorContribution(feature="General Status", impact="LOW", detail="Vitals and lab values within stable target ranges"))
    return factors


def build_warning_flags(patient: PatientData) -> List[str]:
    flags = []
    if patient.OxygenSaturation < 90:
        flags.append("🚨 CRITICAL: SpO2 < 90% — Immediate oxygen therapy & ICU evaluation required.")
    elif patient.OxygenSaturation < 93:
        flags.append("⚠️ Hypoxia: SpO2 < 93% — Supplemental oxygen & pulmonology review needed.")
    if patient.SerumCreatinine > 2.5:
        flags.append("🚨 CRITICAL: Creatinine > 2.5 mg/dL — Severe renal impairment, nephrology consult urgently.")
    elif patient.SerumCreatinine > 1.4:
        flags.append("⚠️ Elevated Creatinine > 1.4 mg/dL — Kidney function compromised, monitor closely.")
    if patient.BloodPressure > 180:
        flags.append("🚨 Hypertensive Crisis: BP > 180 mmHg — Risk of stroke/MI. Immediate antihypertensive treatment.")
    elif patient.BloodPressure > 160:
        flags.append("⚠️ Hypertension Stage 2: BP > 160 mmHg — Review and intensify antihypertensive regimen.")
    if patient.HeartRate > 120:
        flags.append("⚠️ Tachycardia: HR > 120 bpm — Evaluate for arrhythmia, infection, or dehydration.")
    elif patient.HeartRate < 50:
        flags.append("⚠️ Bradycardia: HR < 50 bpm — Cardiology evaluation and medication review.")
    if patient.GlucoseLevel > 300:
        flags.append("🚨 Hyperglycemic Crisis: Glucose > 300 mg/dL — Risk of DKA/HHS. Endocrine consult required.")
    elif patient.GlucoseLevel > 200 and patient.Diabetes == 1:
        flags.append("⚠️ Uncontrolled Diabetes: Glucose > 200 mg/dL — Insulin regimen adjustment needed.")
    if patient.Hemoglobin < 8.0:
        flags.append("🚨 Severe Anemia: Hgb < 8.0 g/dL — Consider blood transfusion evaluation.")
    elif patient.Hemoglobin < 11.0:
        flags.append("⚠️ Anemia Detected: Hgb < 11.0 g/dL — Iron studies, B12, and CBC follow-up required.")
    if patient.HbA1c and patient.HbA1c > 9.0:
        flags.append("⚠️ Poor Glycemic Control: HbA1c > 9% — Long-term diabetes mismanagement, DSME referral.")
    if patient.CholesterolTotal and patient.CholesterolTotal > 240:
        flags.append("⚠️ High Cholesterol: Total cholesterol > 240 mg/dL — Statin therapy or intensification advised.")
    if patient.Fever and patient.Fever > 38.5:
        flags.append("⚠️ Fever Detected: Temperature > 38.5°C — Infectious workup (blood cultures, CXR, CBC) indicated.")
    if patient.ChestPain and patient.ChestPain >= 2:
        flags.append("🚨 Significant Chest Pain Reported — Rule out ACS (troponin, ECG, cardiology evaluation).")
    if patient.WBC and patient.WBC > 12.0:
        flags.append("⚠️ Elevated WBC > 12 — Suspect active infection or inflammatory process.")
    if patient.EmergencyVisits >= 3:
        flags.append("⚠️ Frequent ER Visitor (≥3 visits) — Social Determinants of Health (SDOH) assessment needed.")
    return flags


def build_doctor_advice(patient: PatientData, risk: str, probability: float) -> List[str]:
    advice = []
    name = patient.PatientName or "the patient"
    diag_name = DIAGNOSIS_OVERVIEW.get(patient.PrimaryDiagnosis, ("Unknown", "", "🏥"))[0]

    if risk == "HIGH":
        advice.append(
            f"🩺 CLINICAL ASSESSMENT: {name} presents a HIGH readmission risk ({probability:.1f}%) based on their "
            f"current clinical profile and {diag_name} diagnosis. Immediate transitional care interventions are "
            f"strongly recommended before discharge."
        )
    elif risk == "MEDIUM":
        advice.append(
            f"🩺 CLINICAL ASSESSMENT: {name} presents a MODERATE readmission risk ({probability:.1f}%). "
            f"The {diag_name} diagnosis combined with current vitals suggests the need for close monitoring "
            f"and structured post-discharge follow-up within 48–72 hours."
        )
    else:
        advice.append(
            f"🩺 CLINICAL ASSESSMENT: {name} presents a LOW readmission risk ({probability:.1f}%). "
            f"Current clinical indicators for {diag_name} are within manageable ranges. Standard discharge "
            f"with routine follow-up in 2–3 weeks is appropriate."
        )

    advice.append(
        "💊 MEDICATIONS: Complete a full medication reconciliation before discharge. Educate the patient on "
        "each medication — purpose, dose, timing, and side effects. Ensure prescriptions are filled prior to "
        "leaving the hospital. Polypharmacy (>5 medications) requires pharmacist counselling."
    )

    if patient.PrimaryDiagnosis == 0:
        advice.append(
            "❤️ CARDIOVASCULAR MANAGEMENT: Monitor daily weight for fluid retention (>2 kg gain in 24h is a red flag). "
            "Restrict sodium intake to <2g/day. Educate on low-sodium, heart-healthy diet (DASH diet). "
            "Cardiology follow-up within 7 days of discharge is mandatory for heart failure or MI patients."
        )
    elif patient.PrimaryDiagnosis == 1:
        advice.append(
            "🫁 RESPIRATORY CARE: Confirm proper inhaler technique before discharge. Avoid smoking environments and "
            "allergen triggers at home. Prescribe pulmonary rehabilitation if COPD exacerbation. "
            "Influenza and pneumococcal vaccinations should be offered. SpO2 home monitoring is advised."
        )
    elif patient.PrimaryDiagnosis == 2:
        advice.append(
            "🩸 DIABETES MANAGEMENT: Review home glucose monitoring protocol. Set target fasting glucose of 80–130 mg/dL. "
            "If HbA1c > 8%, refer to endocrinology for regimen adjustment. DSME (Diabetes Self-Management Education) "
            "referral is highly recommended. Foot care education is essential for all diabetic patients."
        )
    elif patient.PrimaryDiagnosis == 3:
        advice.append(
            "🔬 RENAL PROTECTION: Avoid nephrotoxic agents (NSAIDs, contrast agents) post-discharge. "
            "Restrict dietary potassium and sodium. Ensure adequate hydration (unless fluid-restricted). "
            "Nephrology clinic appointment within 2 weeks. Monitor urine output and daily weights at home."
        )

    if patient.SmokingStatus == 2:
        advice.append(
            "🚭 SMOKING CESSATION: Active smoker identified — strongly advise cessation. Provide NRT (nicotine "
            "replacement therapy), counselling referral, or varenicline prescription."
        )
    if patient.AlcoholUse == 2:
        advice.append(
            "🍺 ALCOHOL REDUCTION: Heavy alcohol use detected. Refer to addiction counsellor or de-addiction program."
        )
    if patient.PhysicalActivity == 0:
        advice.append(
            "🏃 PHYSICAL ACTIVITY: Encourage progressive physical activity starting with 10-minute daily walks."
        )

    if patient.ChestPain and patient.ChestPain >= 1:
        advice.append(
            "❤️ CHEST PAIN PROTOCOL: Educate on when to call emergency services. Ensure GTN spray is prescribed if needed."
        )
    if patient.ShortnessOfBreath and patient.ShortnessOfBreath >= 2:
        advice.append(
            "🫁 BREATHLESSNESS MANAGEMENT: Ensure oxygen prescription is appropriate. Teach pursed-lip breathing."
        )
    if patient.Fatigue and patient.Fatigue >= 2:
        advice.append(
            "😴 FATIGUE MANAGEMENT: Rule out anaemia, thyroid dysfunction, or depression."
        )
    if patient.Swelling and patient.Swelling >= 1:
        advice.append(
            "💧 OEDEMA MANAGEMENT: Elevate legs above heart level. Monitor daily weight."
        )

    if risk == "HIGH":
        advice.append(
            "📅 FOLLOW-UP SCHEDULE: (1) Phone call within 24–48 hours. (2) In-person clinic visit within 5–7 days. "
            "(3) Specialist review within 14 days. Assign a dedicated transitional care nurse coordinator."
        )
    elif risk == "MEDIUM":
        advice.append(
            "📅 FOLLOW-UP SCHEDULE: (1) Telephone check-in within 48–72 hours. (2) GP appointment within 7–10 days."
        )
    else:
        advice.append(
            "📅 FOLLOW-UP SCHEDULE: (1) Standard GP follow-up within 2–3 weeks."
        )

    return advice


def build_recommendations(patient: PatientData, risk: str) -> List[str]:
    recs = []
    recs.append("📋 Complete discharge medication reconciliation and patient education.")
    recs.append("💊 Provide written medication schedule in patient's preferred language.")

    if risk == "HIGH":
        recs.append("🚨 HIGH RISK: Assign transitional care manager before discharge.")
        recs.append("📞 Schedule daily nurse phone calls for first 14 days post-discharge.")
    elif risk == "MEDIUM":
        recs.append("⚠️ MODERATE RISK: Structured 48-hour post-discharge telephone check-in.")
        recs.append("📊 Provide home vital signs monitoring kit (BP cuff, pulse oximeter).")
    else:
        recs.append("✅ LOW RISK: Standard discharge with routine GP follow-up in 2–4 weeks.")

    if patient.SerumCreatinine > 1.4:
        recs.append("🧪 Nephrology referral: Creatinine > 1.4 mg/dL — Renal function monitoring required.")
    if patient.Hemoglobin < 11.0:
        recs.append("🩸 Iron studies + B12 panel ordered. Consider oral iron supplementation.")
    if patient.Diabetes == 1 and patient.GlucoseLevel > 180:
        recs.append("🩸 Endocrinology referral: Uncontrolled glucose > 180 mg/dL.")
    if patient.OxygenSaturation < 93:
        recs.append("🫁 Pulmonology assessment: SpO2 < 93% — Home oxygen evaluation.")
    if patient.EmergencyVisits >= 3:
        recs.append("🏥 Social worker assignment for SDOH: Frequent ER utilisation detected.")
    if patient.DischargeLocation == 2:
        recs.append("🏥 SNF Transfer: Ensure warm-handoff summary & medication list faxed to facility.")

    return recs


def save_record_to_sqlite(patient: PatientData, risk: str, prob: float, ts: str):
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO patient_records (
                patient_name, patient_id, age, gender, primary_diagnosis,
                risk_status, readmission_probability, timestamp
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            patient.PatientName or "Anonymous Patient",
            patient.PatientID or f"PID-{int(datetime.now().timestamp())}",
            patient.Age,
            patient.Gender or 0,
            patient.PrimaryDiagnosis,
            risk,
            prob,
            ts
        ))
        conn.commit()
        conn.close()
    except Exception as e:
        logger.error(f"Failed to save record to SQLite: {e}")


# ─────────────────────────────────────────────────────────────────────────────
# ENDPOINTS
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/health", response_model=HealthResponse, tags=["Monitoring"])
def health_check():
    return HealthResponse(
        status="healthy",
        model_loaded=True,
        model_version=MODEL_VERSION,
        timestamp=datetime.utcnow().isoformat() + "Z",
    )


@app.post("/predict", response_model=PredictionResponse, tags=["Prediction"])
def predict(patient: PatientData):
    try:
        feature_vector = np.array([[
            patient.Age, patient.BloodPressure, patient.GlucoseLevel, patient.BMI,
            patient.DaysInHospital, patient.NumPriorVisits, patient.Diabetes,
            patient.HeartRate, patient.OxygenSaturation, patient.Hypertension,
            patient.NumMedications, patient.EmergencyVisits, patient.SerumCreatinine,
            patient.Hemoglobin, patient.PrimaryDiagnosis, patient.DischargeLocation,
        ]], dtype=float)

        feature_scaled  = scaler.transform(feature_vector)
        prob_raw        = float(model.predict_proba(feature_scaled)[0][1])
        probability     = round(prob_raw * 100, 2)
        risk            = classify_risk(probability)

        diag_info       = DIAGNOSIS_OVERVIEW.get(patient.PrimaryDiagnosis, ("Unknown", "No information available.", "🏥"))
        disease_overview = f"{diag_info[2]} {diag_info[0]}: {diag_info[1]}"
        symptom_summary  = build_symptom_summary(patient)
        risk_factors     = compute_patient_risk_factors(patient)
        doctor_advice    = build_doctor_advice(patient, risk, probability)
        recommendations  = build_recommendations(patient, risk)
        warning_flags    = build_warning_flags(patient)
        ts               = datetime.utcnow().isoformat() + "Z"

        # Save to SQLite database
        save_record_to_sqlite(patient, risk, probability, ts)

        return PredictionResponse(
            readmission_probability=probability,
            risk_status=risk,
            disease_overview=disease_overview,
            symptom_summary=symptom_summary,
            top_risk_factors=risk_factors,
            doctor_advice=doctor_advice,
            recommendations=recommendations,
            warning_flags=warning_flags,
            model_version=MODEL_VERSION,
            timestamp=ts,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(exc)}")


@app.post("/predict-batch", response_model=List[PredictionResponse], tags=["Batch Prediction"])
def predict_batch(patients: List[PatientData]):
    return [predict(p) for p in patients]


@app.post("/predict-batch-csv", tags=["Batch Prediction"])
async def predict_batch_csv(file: UploadFile = File(...)):
    """High-speed vectorized batch CSV prediction using NumPy and XGBoost."""
    try:
        contents = await file.read()
        text = contents.decode("utf-8-sig", errors="ignore")
        reader = csv.DictReader(io.StringIO(text))
        
        rows = list(reader)
        if not rows:
            raise HTTPException(status_code=400, detail="Uploaded CSV file is empty.")
            
        feature_matrix = []
        patient_meta = []
        
        for idx, row in enumerate(rows):
            try:
                features = [
                    float(row.get("Age", 60)),
                    float(row.get("BloodPressure", 130)),
                    float(row.get("GlucoseLevel", 120)),
                    float(row.get("BMI", 26.0)),
                    float(row.get("DaysInHospital", 5)),
                    float(row.get("NumPriorVisits", 2)),
                    float(row.get("Diabetes", 0)),
                    float(row.get("HeartRate", 80)),
                    float(row.get("OxygenSaturation", 96)),
                    float(row.get("Hypertension", 0)),
                    float(row.get("NumMedications", 6)),
                    float(row.get("EmergencyVisits", 1)),
                    float(row.get("SerumCreatinine", 1.1)),
                    float(row.get("Hemoglobin", 12.5)),
                    float(row.get("PrimaryDiagnosis", 0)),
                    float(row.get("DischargeLocation", 0)),
                ]
            except Exception:
                continue
                
            feature_matrix.append(features)
            patient_meta.append({
                "patient_name": row.get("PatientName", f"Patient #{idx + 1}"),
                "patient_id": row.get("PatientID", f"PT-{idx + 1:04d}"),
                "age": int(float(row.get("Age", 60))),
                "primary_diagnosis": int(float(row.get("PrimaryDiagnosis", 0))),
                "days_in_hospital": int(float(row.get("DaysInHospital", 5))),
            })
            
        if not feature_matrix:
            raise HTTPException(status_code=400, detail="No valid patient rows found in CSV.")
            
        X = np.array(feature_matrix)
        X_scaled = scaler.transform(X)
        probas = model.predict_proba(X_scaled)[:, 1] * 100.0
        
        results = []
        high_count = 0
        med_count = 0
        low_count = 0
        now_str = datetime.utcnow().isoformat() + "Z"
        
        db_records = []
        for i, prob in enumerate(probas):
            p_val = float(round(prob, 2))
            if p_val >= 65.0:
                risk = "HIGH"
                high_count += 1
            elif p_val >= 35.0:
                risk = "MEDIUM"
                med_count += 1
            else:
                risk = "LOW"
                low_count += 1
                
            meta = patient_meta[i]
            results.append({
                "patient_name": meta["patient_name"],
                "patient_id": meta["patient_id"],
                "age": meta["age"],
                "primary_diagnosis": meta["primary_diagnosis"],
                "days_in_hospital": meta["days_in_hospital"],
                "readmission_probability": p_val,
                "risk_status": risk,
            })
            
            db_records.append((
                meta["patient_name"],
                meta["patient_id"],
                meta["age"],
                0,
                meta["primary_diagnosis"],
                risk,
                p_val,
                now_str
            ))
            
        try:
            conn = sqlite3.connect(DB_PATH)
            cur = conn.cursor()
            cur.executemany("""
                INSERT INTO patient_records (
                    patient_name, patient_id, age, gender, primary_diagnosis, risk_status, readmission_probability, timestamp
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, db_records)
            conn.commit()
            conn.close()
        except Exception as dbe:
            logger.warning(f"Batch DB logging warning: {dbe}")
            
        avg_prob = float(round(np.mean(probas), 2))
        
        return {
            "total_patients": len(results),
            "high_risk_count": high_count,
            "medium_risk_count": med_count,
            "low_risk_count": low_count,
            "average_probability": avg_prob,
            "patients": results,
            "timestamp": now_str,
            "model_version": MODEL_VERSION
        }
    except Exception as e:
        logger.error(f"Error in predict_batch_csv: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/predict-cohort-test", tags=["Batch Prediction"])
def predict_cohort_test(count: int = 10000):
    """High-speed 10,000 patient cohort evaluation directly from dataset."""
    try:
        csv_file = "patient_readmission_data.csv"
        if not os.path.exists(csv_file):
            raise HTTPException(status_code=404, detail="Dataset file not found.")
            
        df = pd.read_csv(csv_file, nrows=count)
        X = df[FEATURE_ORDER].values
        X_scaled = scaler.transform(X)
        probas = model.predict_proba(X_scaled)[:, 1] * 100.0
        
        high_mask = probas >= 65.0
        med_mask = (probas >= 35.0) & (probas < 65.0)
        low_mask = probas < 35.0
        
        high_count = int(np.sum(high_mask))
        med_count = int(np.sum(med_mask))
        low_count = int(np.sum(low_mask))
        avg_prob = float(round(float(np.mean(probas)), 2))
        
        diag_names = {
            0: "Cardiovascular",
            1: "Respiratory",
            2: "Diabetes / Metabolic",
            3: "Renal",
            4: "Other"
        }
        departments = {}
        for d_id, d_name in diag_names.items():
            mask = df["PrimaryDiagnosis"] == d_id
            c = int(np.sum(mask))
            avg_d = float(round(float(np.mean(probas[mask])), 1)) if c > 0 else 0.0
            high_d = int(np.sum(high_mask & mask))
            departments[d_name] = {
                "total": c,
                "high_risk": high_d,
                "average_risk": avg_d
            }
            
        top_indices = np.argsort(probas)[::-1][:50]
        top_patients = []
        for idx in top_indices:
            p_val = float(round(probas[idx], 1))
            risk_tier = "HIGH" if p_val >= 65.0 else ("MEDIUM" if p_val >= 35.0 else "LOW")
            top_patients.append({
                "patient_id": f"PT-{(idx + 1):05d}",
                "patient_name": f"Patient #{idx + 1}",
                "age": int(df["Age"].iloc[idx]),
                "primary_diagnosis": int(df["PrimaryDiagnosis"].iloc[idx]),
                "days_in_hospital": int(df["DaysInHospital"].iloc[idx]),
                "readmission_probability": p_val,
                "risk_status": risk_tier,
            })
            
        now_str = datetime.utcnow().isoformat() + "Z"
        
        return {
            "total_patients": len(df),
            "high_risk_count": high_count,
            "medium_risk_count": med_count,
            "low_risk_count": low_count,
            "average_probability": avg_prob,
            "departments": departments,
            "patients": top_patients,
            "timestamp": now_str,
            "model_version": MODEL_VERSION
        }
    except Exception as e:
        logger.error(f"Error in predict_cohort_test: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/history", tags=["History Database"])
def get_patient_history():
    """Retrieve saved patient assessment history from SQLite database."""
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM patient_records ORDER BY id DESC LIMIT 100")
        rows = cursor.fetchall()
        conn.close()
        return [dict(r) for r in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")


# ─────────────────────────────────────────────────────────────────────────────
# LAB REPORT PDF UPLOAD — Extract Clinical Values & Auto-Fill
# ─────────────────────────────────────────────────────────────────────────────

@app.post("/extract-lab-report", tags=["Lab Report"])
async def extract_lab_report(file: UploadFile = File(...)):
    """Upload ANY patient lab report or discharge summary PDF (text-based, multi-column,
    or scanned image PDF). Uses PyMuPDF sorted text extraction + automatic Tesseract OCR
    fallback, normalizes units (mmol/L -> mg/dL, umol/L -> mg/dL, g/L -> g/dL), and
    returns structured clinical values to auto-fill and predict readmission risk.
    """
    import re

    try:
        contents = await file.read()
        if not contents:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")

        def _ocr_pixmap_to_text(pix) -> str:
            """Run PIL preprocessing + Tesseract OCR on a PyMuPDF pixmap."""
            import pytesseract
            from PIL import Image, ImageOps, ImageFilter

            img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
            gray = ImageOps.grayscale(img)
            # Upscale smaller scans & boost contrast for sharper OCR
            if gray.width < 1500:
                scale = 1.5
                gray = gray.resize(
                    (int(gray.width * scale), int(gray.height * scale)),
                    Image.Resampling.BICUBIC,
                )
            gray = ImageOps.autocontrast(gray)
            sharp = gray.filter(ImageFilter.SHARPEN)
            text_sharp = pytesseract.image_to_string(sharp, config="--psm 6")
            if len(text_sharp.strip()) < 30:
                text_gray = pytesseract.image_to_string(gray, config="--psm 4")
                return text_gray if len(text_gray.strip()) > len(text_sharp.strip()) else text_sharp
            return text_sharp

        # ── Extract text from every page (with automatic per-page OCR fallback) ──
        full_text = ""
        text_pages = 0
        ocr_pages = 0

        try:
            import pymupdf
        except ImportError:
            import fitz as pymupdf

        try:
            doc = pymupdf.open(stream=contents, filetype="pdf")
            for page in doc:
                # Sorted text keeps table rows aligned across columns
                page_text = page.get_text("text", sort=True) or ""
                if len(page_text.strip()) >= 40:
                    full_text += page_text + "\n"
                    text_pages += 1
                else:
                    # Scanned / image-only page -> render at 250 DPI and OCR
                    try:
                        pix = page.get_pixmap(dpi=250, alpha=False)
                        ocr_text = _ocr_pixmap_to_text(pix)
                        full_text += ocr_text + "\n"
                        ocr_pages += 1
                    except Exception as ocr_err:
                        logger.warning(f"OCR fallback failed on page: {ocr_err}")
                        full_text += page_text + "\n"
            doc.close()
        except Exception as pdf_err:
            logger.warning(f"PyMuPDF failed ({pdf_err}), trying pypdf fallback...")
            try:
                from pypdf import PdfReader as _PR
                reader = _PR(io.BytesIO(contents))
                for page in reader.pages:
                    full_text += (page.extract_text() or "") + "\n"
                text_pages = len(reader.pages)
            except Exception:
                # Maybe the user uploaded an image renamed as .pdf or raw image bytes
                try:
                    import pytesseract
                    from PIL import Image
                    img = Image.open(io.BytesIO(contents)).convert("RGB")
                    full_text = pytesseract.image_to_string(img, config="--psm 6")
                    ocr_pages = 1
                except Exception:
                    raise HTTPException(
                        status_code=422,
                        detail="Could not read this file. Please upload a valid PDF lab report."
                    )

        extraction_method = (
            "hybrid" if (text_pages > 0 and ocr_pages > 0)
            else ("ocr" if ocr_pages > 0 else "text")
        )
        logger.info(f"Lab report extracted ({extraction_method}): {len(full_text)} chars")

        if len(full_text.strip()) < 15:
            raise HTTPException(
                status_code=422,
                detail="Could not detect readable text or numbers in this PDF even after OCR."
            )

        lines = [re.sub(r'\s+', ' ', l).strip() for l in full_text.splitlines() if l.strip()]
        full_lower = full_text.lower()

        # ── Robust Table & Line Parser (with unit capture) ──
        def extract_val_with_unit(keywords, lines_list, exclude_keywords=None, min_v=None, max_v=None):
            def _valid(v):
                if min_v is not None and v < min_v:
                    return False
                if max_v is not None and v > max_v:
                    return False
                return True

            # 1. Same-line match (e.g. "Fasting Glucose : 142.5 mg/dL")
            for line in lines_list:
                if exclude_keywords and any(re.search(ex, line, re.IGNORECASE) for ex in exclude_keywords):
                    continue
                for pat in keywords:
                    m = re.search(rf'(?:{pat})[^0-9\n]{{0,35}}?(\d+(?:[.,]\d+)?)\s*([a-zA-Zµ/%^0-9]*)', line, re.IGNORECASE)
                    if m:
                        try:
                            val = float(m.group(1).replace(',', '.'))
                            if _valid(val):
                                return val, (m.group(2) or "").lower()
                        except ValueError:
                            pass

            # 2. Multi-line / table cell fallback (label on line i, value on line i+1..i+3)
            for i, line in enumerate(lines_list):
                if exclude_keywords and any(re.search(ex, line, re.IGNORECASE) for ex in exclude_keywords):
                    continue
                for pat in keywords:
                    if re.search(rf'{pat}', line, re.IGNORECASE):
                        for j in range(i + 1, min(i + 4, len(lines_list))):
                            nm = re.match(r'^(\d+(?:[.,]\d+)?)\s*([a-zA-Zµ/%^0-9]*)', lines_list[j])
                            if nm:
                                try:
                                    val = float(nm.group(1).replace(',', '.'))
                                    if _valid(val):
                                        return val, (nm.group(2) or "").lower()
                                except ValueError:
                                    pass
            return None, ""

        def extract_val(keywords, lines_list, exclude_keywords=None, min_v=None, max_v=None):
            v, _ = extract_val_with_unit(keywords, lines_list, exclude_keywords, min_v, max_v)
            return v

        def extract_bp(lines_list):
            for i, line in enumerate(lines_list):
                m = re.search(r'(?:Blood\s*Pressure|Systolic\s*/\s*Diastolic|\bBP\b)[\s:=-]*(\d{2,3})\s*[/\\]\s*(\d{2,3})', line, re.IGNORECASE)
                if m:
                    return int(m.group(1))
                m_single = re.search(r'(?:Systolic\s*(?:BP|Blood\s*Pressure)?|\bSBP\b)[\s:=-]*(\d{2,3})\b', line, re.IGNORECASE)
                if m_single:
                    return int(m_single.group(1))
                if re.search(r'Blood\s*Pressure|\bBP\b', line, re.IGNORECASE):
                    for j in range(i + 1, min(i + 4, len(lines_list))):
                        m2 = re.search(r'^(\d{2,3})\s*[/\\]\s*(\d{2,3})', lines_list[j])
                        if m2:
                            return int(m2.group(1))
            return None

        # ── Extract Demographics ──
        patient_name = None
        for l in lines:
            m = re.search(r'(?:Patient\s*Name|Name\s*of\s*Patient|Name)\s*[:\-=]\s*([A-Za-z][A-Za-z.\s]{1,40})', l, re.IGNORECASE)
            if m:
                candidate = re.split(r'\s{2,}|Patient\s*ID|MRN|Age|Gender|Sex', m.group(1), flags=re.IGNORECASE)[0].strip(" :-\t")
                if len(candidate) >= 2:
                    patient_name = candidate
                    break

        age = None
        for l in lines:
            m = re.search(r'(?:Age(?:\s*/\s*(?:Gender|Sex))?\s*[:\-=]?\s*(\d{1,3})\s*(?:Y|Yr|Yrs|Years)?|\b(\d{1,3})\s*(?:Y|Yrs|Years)\s*/\s*[MF])', l, re.IGNORECASE)
            if m:
                raw_age = int(m.group(1) or m.group(2))
                if 1 <= raw_age <= 120:
                    age = raw_age
                    break

        gender = None
        for l in lines:
            if re.search(r'(?:Gender|Sex)\s*[:\-=]?\s*.*?\b(Female|Woman|F)\b', l, re.IGNORECASE) or re.search(r'/\s*(?:Female|F)\b', l, re.IGNORECASE):
                gender = 1
                break
            elif re.search(r'(?:Gender|Sex)\s*[:\-=]?\s*.*?\b(Male|Man|M)\b', l, re.IGNORECASE) or re.search(r'/\s*(?:Male|M)\b', l, re.IGNORECASE):
                gender = 0
                break

        patient_id = None
        for l in lines:
            m = re.search(r'(?:Patient\s*ID\s*/\s*MRN|Patient\s*ID|MRN|UHID|Reg(?:\.|istration)?\s*No)\s*[:\-=]\s*([A-Za-z0-9\-_/]+)', l, re.IGNORECASE)
            if m:
                patient_id = m.group(1).strip()
                break

        # ── Extract Clinical Biomarkers (with unit normalization) ──
        glucose, glucose_unit = extract_val_with_unit([
            r'Fasting\s+Blood\s+Glucose', r'Fasting\s+Plasma\s+Glucose', r'Fasting\s+Glucose',
            r'\bFBS\b', r'\bFPG\b', r'Glucose,?\s*Fasting', r'Blood\s+Glucose',
            r'Post\s*Prandial.*?Glucose', r'\bPPBS\b', r'Random\s+Blood\s+Sugar', r'\bRBS\b', r'Blood\s+Sugar', r'\bGlucose\b'
        ], lines, exclude_keywords=[r'estimated\s+average', r'\beAG\b', r'urine'], min_v=1.5, max_v=600)
        if glucose is not None and ('mmol' in glucose_unit or glucose < 30):
            glucose = round(glucose * 18.018, 1)

        hemoglobin, hb_unit = extract_val_with_unit([
            r'Total\s+Hemoglobin', r'Hemoglobin\b', r'Haemoglobin\b', r'Hb\s*%', r'\bHGB\b', r'\bHb\b'
        ], lines, exclude_keywords=[r'glycated', r'glycosylated', r'hba1c', r'a1c', r'estimated', r'\bmch\b', r'\bmchc\b'], min_v=3.0, max_v=250.0)
        if hemoglobin is not None and ('g/l' in hb_unit or hemoglobin > 30):
            hemoglobin = round(hemoglobin / 10.0, 1)

        creatinine, creat_unit = extract_val_with_unit([
            r'Serum\s+Creatinine', r'Creatinine,?\s*Serum', r'S\.?\s*Creatinine', r'Sr\.?\s*Creatinine', r'\bCreatinine\b'
        ], lines, exclude_keywords=[r'urine', r'clearance', r'ratio', r'egfr'], min_v=0.1, max_v=1500.0)
        if creatinine is not None and ('umol' in creat_unit or 'µmol' in creat_unit or creatinine > 20):
            creatinine = round(creatinine / 88.4, 2)

        hba1c = extract_val([
            r'Glycated\s+Hemoglobin', r'Glycosylated\s+Hemoglobin', r'HbA1c', r'\bA1c\b'
        ], lines, min_v=3.0, max_v=20.0)

        bp = extract_bp(lines)

        heart_rate = extract_val([
            r'Heart\s*Rate', r'Pulse\s*Rate', r'\bPulse\b', r'\bHR\b', r'\bPR\b'
        ], lines, min_v=30, max_v=220)

        bmi = extract_val([
            r'Body\s*Mass\s*Index', r'\bBMI\b'
        ], lines, min_v=10, max_v=65)

        spo2 = extract_val([
            r'Oxygen\s*Saturation', r'\bSpO2\b', r'O2\s*Sat', r'o2sat'
        ], lines, min_v=50, max_v=100)

        cholesterol = extract_val([r'Total\s+Cholesterol', r'\bCholesterol\b'], lines, exclude_keywords=[r'ldl', r'hdl', r'vldl'], min_v=50, max_v=600)
        ldl = extract_val([r'LDL\s*\(Bad', r'LDL\s*Cholesterol', r'\bLDL\b', r'Low\s+Density'], lines, min_v=10, max_v=400)
        wbc = extract_val([r'White\s+Blood\s+Cell', r'Total\s+Leukocyte', r'Total\s+WBC', r'\bWBC\b', r'\bTLC\b'], lines, min_v=0.5, max_v=100000)
        sodium = extract_val([r'Serum\s+Sodium', r'\bSodium\b', r'Na\+'], lines, min_v=100, max_v=180)
        potassium = extract_val([r'Serum\s+Potassium', r'\bPotassium\b', r'K\+'], lines, min_v=1.5, max_v=10)
        days_in_hospital = extract_val([r'Days\s+in\s+Hospital', r'Length\s+of\s+Stay', r'Hospital\s+Stay', r'\bLOS\b'], lines, min_v=1, max_v=60)

        # ── Build Extracted Values Response ──
        extracted = {}
        warnings_list = []

        if patient_name:
            extracted["PatientName"] = patient_name
        if patient_id:
            extracted["PatientID"] = patient_id
        if age and 18 <= age <= 120:
            extracted["Age"] = age
        if gender is not None:
            extracted["Gender"] = gender

        if glucose is not None:
            extracted["GlucoseLevel"] = int(round(min(450, max(50, glucose))))
            if glucose >= 126:
                extracted["Diabetes"] = 1
                warnings_list.append(f"Fasting Glucose {round(glucose, 1)} mg/dL — indicates Diabetes (≥126)")
            elif glucose >= 100:
                warnings_list.append(f"Fasting Glucose {round(glucose, 1)} mg/dL — Prediabetic range")

        if hemoglobin is not None and 3 <= hemoglobin <= 25:
            extracted["Hemoglobin"] = round(hemoglobin, 1)
            if hemoglobin < 12:
                warnings_list.append(f"Hemoglobin {extracted['Hemoglobin']} g/dL — Low (Anemia)")

        if creatinine is not None and 0.1 <= creatinine <= 15:
            extracted["SerumCreatinine"] = round(creatinine, 2)
            if creatinine > 1.3:
                warnings_list.append(f"Serum Creatinine {extracted['SerumCreatinine']} mg/dL — Elevated (Renal Stress)")

        if bp is not None and 60 <= bp <= 220:
            extracted["BloodPressure"] = int(bp)
            if bp >= 140:
                extracted["Hypertension"] = 1
                warnings_list.append(f"Blood Pressure {int(bp)} mmHg — Hypertensive (≥140)")

        if heart_rate is not None and 30 <= heart_rate <= 220:
            extracted["HeartRate"] = int(round(heart_rate))
            if heart_rate > 100:
                warnings_list.append(f"Heart Rate {extracted['HeartRate']} bpm — Tachycardia")

        if bmi is not None and 10 <= bmi <= 65:
            extracted["BMI"] = round(bmi, 1)
            if bmi >= 30:
                warnings_list.append(f"BMI {extracted['BMI']} — Obese")

        if spo2 is not None and 50 <= spo2 <= 100:
            extracted["OxygenSaturation"] = int(round(spo2))
            if spo2 < 95:
                warnings_list.append(f"SpO2 {extracted['OxygenSaturation']}% — Hypoxemia Warning")

        if days_in_hospital is not None:
            extracted["DaysInHospital"] = int(round(days_in_hospital))

        # Infer Diabetes / Hypertension / PrimaryDiagnosis from clinical context if not already set
        if "Diabetes" not in extracted and (
            (hba1c is not None and hba1c >= 6.5) or
            re.search(r'\b(type\s*[12]\s*diabetes|diabetic|diabetes\s*mellitus)\b', full_lower)
        ):
            extracted["Diabetes"] = 1

        if "Hypertension" not in extracted and re.search(r'\b(hypertension|hypertensive|\bhtn\b)\b', full_lower):
            extracted["Hypertension"] = 1

        if re.search(r'\b(cardiac|cardiovascular|heart\s*failure|myocardial|angina|coronary)\b', full_lower):
            extracted["PrimaryDiagnosis"] = 0
        elif re.search(r'\b(copd|pneumonia|asthma|respiratory|bronchitis)\b', full_lower):
            extracted["PrimaryDiagnosis"] = 1
        elif re.search(r'\b(renal|kidney|ckd|nephropathy)\b', full_lower) or (creatinine is not None and creatinine > 1.5):
            extracted["PrimaryDiagnosis"] = 3
        elif extracted.get("Diabetes") == 1:
            extracted["PrimaryDiagnosis"] = 2

        # Extended Labs
        if hba1c is not None:
            extracted["HbA1c"] = round(hba1c, 1)
        if cholesterol is not None:
            extracted["CholesterolTotal"] = round(cholesterol, 1)
        if ldl is not None:
            extracted["LDL"] = round(ldl, 1)
        if wbc is not None:
            extracted["WBC"] = round(wbc / 1000 if wbc > 100 else wbc, 1)
        if sodium is not None:
            extracted["SodiumLevel"] = round(sodium, 1)
        if potassium is not None:
            extracted["PotassiumLevel"] = round(potassium, 1)

        return {
            "success": True,
            "extraction_method": extraction_method,
            "extracted_values": extracted,
            "fields_found": len(extracted),
            "warnings": warnings_list,
            "raw_text_preview": full_text[:350],
            "message": f"Extracted {len(extracted)} clinical values ({extraction_method.upper()} mode)."
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error extracting lab report: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to process lab report: {str(e)}")


@app.post("/predict-from-pdf", tags=["Lab Report"])
async def predict_from_pdf(file: UploadFile = File(...)):
    """One-step universal PDF prediction: extracts clinical values from any PDF
    (text, table, or scanned image), fills safe clinical baselines for any missing
    admission fields, and runs the XGBoost readmission prediction immediately.
    """
    extraction = await extract_lab_report(file=file)
    ext = extraction["extracted_values"]

    baseline = {
        "PatientName": "PDF Patient",
        "PatientID": "PDF-AUTO",
        "Gender": 0,
        "WardType": 0,
        "Age": 50,
        "BloodPressure": 122,
        "GlucoseLevel": 102,
        "BMI": 24.5,
        "DaysInHospital": 3,
        "NumPriorVisits": 1,
        "Diabetes": 0,
        "HeartRate": 76,
        "OxygenSaturation": 97,
        "Hypertension": 0,
        "NumMedications": 4,
        "EmergencyVisits": 0,
        "SerumCreatinine": 1.0,
        "Hemoglobin": 13.0,
        "PrimaryDiagnosis": 4,
        "DischargeLocation": 0,
    }
    merged = {**baseline, **ext}
    # Clamp values to PatientData bounds so prediction never fails validation
    merged["Age"] = int(min(120, max(18, merged["Age"])))
    merged["BloodPressure"] = int(min(220, max(60, merged["BloodPressure"])))
    merged["GlucoseLevel"] = int(min(450, max(50, merged["GlucoseLevel"])))
    merged["BMI"] = float(min(65.0, max(10.0, merged["BMI"])))
    merged["HeartRate"] = int(min(190, max(40, merged["HeartRate"])))
    merged["OxygenSaturation"] = int(min(100, max(70, merged["OxygenSaturation"])))
    merged["SerumCreatinine"] = float(min(10.0, max(0.4, merged["SerumCreatinine"])))
    merged["Hemoglobin"] = float(min(20.0, max(5.0, merged["Hemoglobin"])))

    patient = PatientData(**merged)
    prediction = predict(patient)
    defaulted_fields = [k for k in baseline.keys() if k not in ext]

    return {
        "extraction": extraction,
        "patient_data": merged,
        "defaulted_fields": defaulted_fields,
        "prediction": prediction,
    }


@app.get("/sample-lab-report/download", tags=["Lab Report"])
async def download_sample_lab_report():
    """Download the sample Metropolis Pathology Lab Report PDF."""
    pdf_path = os.path.join(os.path.dirname(__file__), "sample_patient_lab_report.pdf")
    if not os.path.exists(pdf_path):
        raise HTTPException(status_code=404, detail="Sample lab report PDF not found.")
    return FileResponse(
        pdf_path,
        media_type="application/pdf",
        filename="Metropolis_Sample_Patient_Lab_Report.pdf"
    )


@app.post("/extract-sample-lab-report", tags=["Lab Report"])
async def extract_sample_lab_report():
    """Extract clinical values from the built-in sample pathology lab report (1-Click demo)."""
    pdf_path = os.path.join(os.path.dirname(__file__), "sample_patient_lab_report.pdf")
    if not os.path.exists(pdf_path):
        raise HTTPException(status_code=404, detail="Sample lab report PDF not found.")
    
    with open(pdf_path, "rb") as f:
        pdf_bytes = f.read()

    # Reuse extract_lab_report logic via a dummy UploadFile-like wrapper
    class DummyUpload:
        async def read(self):
            return pdf_bytes

    return await extract_lab_report(file=DummyUpload())

