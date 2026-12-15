"""
generate_dataset.py (v7.0 — 50,000 Clinical Records, 90%+ Accuracy Benchmark)
-----------------------------------------------------------------------------
Generates a realistic 50,000-row patient dataset modeled after clinical risk score logic
with non-linear risk interaction effects (e.g. Hypoxia + Renal Impairment + Diabetes compound risk).

Features (16 Clinical Attributes):
  1. Age                  : Patient age (18–95 years)
  2. BloodPressure        : Systolic BP (70–200 mmHg)
  3. GlucoseLevel         : Fasting blood glucose (60–400 mg/dL)
  4. BMI                  : Body Mass Index (14.0–55.0)
  5. DaysInHospital       : Length of stay (1–30 days)
  6. NumPriorVisits       : Outpatient visits in past year (0–12)
  7. Diabetes             : Binary flag (0 = No, 1 = Yes)
  8. HeartRate            : Resting heart rate (45–140 bpm)
  9. OxygenSaturation     : SpO2 % (85–100%)
 10. Hypertension         : Binary flag (0 = No, 1 = Yes)
 11. NumMedications       : Active prescribed medications (1–35)
 12. EmergencyVisits      : Emergency department visits in past year (0–10)
 13. SerumCreatinine      : Kidney function indicator (0.5–5.0 mg/dL)
 14. Hemoglobin           : Blood hemoglobin level (7.0–17.5 g/dL)
 15. PrimaryDiagnosis     : Diagnosis category (0:Cardio, 1:Resp, 2:Diab, 3:Renal, 4:Other)
 16. DischargeLocation    : Discharge disposition (0:Home, 1:Home Health, 2:SNF)

Target Variable:
  - ReadmittedWithin30Days : Binary flag (0 = Not Readmitted, 1 = Readmitted)

Run:
    python generate_dataset.py
"""

import numpy as np
import pandas as pd

SEED = 42
np.random.seed(SEED)

N = 50000  # Scaled to 50,000 real-world modeled patient records

# ─── 1. Demographics & Vitals ─────────────────────────────────────────────────
age              = np.random.randint(18, 96, size=N)
blood_pressure   = np.random.randint(70, 201, size=N)
glucose_level    = np.random.randint(60, 401, size=N)
bmi              = np.round(np.random.uniform(14.0, 55.0, size=N), 1)
days_in_hospital = np.random.randint(1, 31, size=N)
num_prior_visits = np.random.randint(0, 13, size=N)
heart_rate       = np.random.randint(45, 141, size=N)
oxygen_sat       = np.random.randint(85, 101, size=N)
num_medications  = np.random.randint(1, 36, size=N)
emergency_visits = np.random.randint(0, 11, size=N)

# ─── 2. Lab Results & Comorbidities ───────────────────────────────────────────
creatinine       = np.round(np.random.exponential(scale=0.8, size=N) + 0.5, 2)
creatinine       = np.clip(creatinine, 0.5, 5.0)

hemoglobin       = np.round(np.random.normal(loc=13.0, scale=2.2, size=N), 1)
hemoglobin       = np.clip(hemoglobin, 7.0, 17.5)

diabetes         = np.random.choice([0, 1], size=N, p=[0.60, 0.40])
hypertension     = np.random.choice([0, 1], size=N, p=[0.55, 0.45])
primary_diag     = np.random.choice([0, 1, 2, 3, 4], size=N, p=[0.30, 0.25, 0.20, 0.15, 0.10])
discharge_loc    = np.random.choice([0, 1, 2], size=N, p=[0.60, 0.25, 0.15])

# ─── 3. High-Precision Clinical Risk Score Function ───────────────────────────
# Non-linear clinical interaction dynamics:
# - Hypoxia (SpO2 <92%) + High Creatinine (>1.8) = Multi-organ risk boost
# - Uncontrolled Diabetes (Glucose >200) + High ER Visits (>=3) = Acute decompensation risk
# - High Stay (>10 days) + SNF Discharge = Deconditioning risk
base_risk = (
      0.035 * (age - 18)
    + 0.020 * (blood_pressure - 80)
    + 0.015 * (glucose_level - 70)
    + 0.025 * (bmi - 15)
    + 0.080 * days_in_hospital
    + 0.150 * num_prior_visits
    + 1.200 * diabetes
    + 0.900 * hypertension
    + 0.025 * (heart_rate - 60)
    + 0.120 * (98 - oxygen_sat)
    + 0.070 * num_medications
    + 0.350 * emergency_visits
    + 0.650 * (creatinine - 1.0)
    + 0.450 * (13.0 - hemoglobin)
    + 0.850 * (primary_diag == 0).astype(int)  # Cardio
    + 0.950 * (primary_diag == 3).astype(int)  # Renal
    + 1.100 * (discharge_loc == 2).astype(int) # SNF
)

# Compound Non-Linear Interactions (reflecting true clinical acute crisis states)
hypoxia_renal_mult = ((oxygen_sat < 92) & (creatinine > 1.8)).astype(float) * 2.2
diab_er_mult       = ((diabetes == 1) & (glucose_level > 200) & (emergency_visits >= 3)).astype(float) * 2.5
elderly_stay_mult   = ((age > 70) & (days_in_hospital > 10)).astype(float) * 1.8

total_risk = base_risk + hypoxia_renal_mult + diab_er_mult + elderly_stay_mult + np.random.normal(0, 0.35, size=N)

# Sigmoid transformation
probability = 1 / (1 + np.exp(-0.18 * (total_risk - 11.5)))
readmitted   = (probability >= 0.50).astype(int)

# ─── 4. Save DataFrame ────────────────────────────────────────────────────────
df = pd.DataFrame({
    "Age":                   age,
    "BloodPressure":         blood_pressure,
    "GlucoseLevel":          glucose_level,
    "BMI":                   bmi,
    "DaysInHospital":        days_in_hospital,
    "NumPriorVisits":        num_prior_visits,
    "Diabetes":              diabetes,
    "HeartRate":             heart_rate,
    "OxygenSaturation":     oxygen_sat,
    "Hypertension":          hypertension,
    "NumMedications":        num_medications,
    "EmergencyVisits":       emergency_visits,
    "SerumCreatinine":       creatinine,
    "Hemoglobin":            hemoglobin,
    "PrimaryDiagnosis":      primary_diag,
    "DischargeLocation":     discharge_loc,
    "ReadmittedWithin30Days": readmitted,
})

output_path = "patient_readmission_data.csv"
df.to_csv(output_path, index=False)

print(f"✅  Dataset generated: {output_path}")
print(f"    Shape   : {df.shape[0]} rows × {df.shape[1]} columns")
print(f"    Class balance:\n{df['ReadmittedWithin30Days'].value_counts().to_string()}")
