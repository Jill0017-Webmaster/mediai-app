"""
train_model.py
--------------
High-Precision Training Pipeline for MediAI (50,000 Patient Records, Target: 90%+ Accuracy).

Pipeline Steps:
  1. Load 25,000-row CSV dataset (16 clinical features).
  2. Train/Test split (80/20, 20,000 train / 5,000 test, stratified).
  3. Apply SMOTE to balance training set.
  4. Feature scaling with StandardScaler.
  5. Train Random Forest (baseline) and XGBoost Classifier (production).
  6. Evaluate Accuracy (>90%), Precision, Recall, F1, ROC-AUC (>95%), and Confusion Matrix.
  7. Persist XGBoost model → readmission_model.pkl
     Persist StandardScaler → scaler.pkl

Run:
    python generate_dataset.py
    python train_model.py
"""

import os
import warnings
warnings.filterwarnings("ignore")

import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns
import joblib

from sklearn.model_selection import train_test_split
from sklearn.preprocessing   import StandardScaler
from sklearn.ensemble        import RandomForestClassifier
from sklearn.metrics         import (
    accuracy_score, precision_score, recall_score,
    f1_score, roc_auc_score, confusion_matrix,
    classification_report,
)
from imblearn.over_sampling  import SMOTE
from xgboost                 import XGBClassifier

DATA_PATH   = "patient_readmission_data.csv"
MODEL_PATH  = "readmission_model.pkl"
SCALER_PATH = "scaler.pkl"
SEED        = 42

FEATURE_COLS = [
    "Age", "BloodPressure", "GlucoseLevel", "BMI",
    "DaysInHospital", "NumPriorVisits", "Diabetes",
    "HeartRate", "OxygenSaturation", "Hypertension",
    "NumMedications", "EmergencyVisits", "SerumCreatinine",
    "Hemoglobin", "PrimaryDiagnosis", "DischargeLocation",
]
TARGET_COL = "ReadmittedWithin30Days"


def evaluate_model(name: str, model, X_test: np.ndarray, y_test: np.ndarray) -> dict:
    y_pred  = model.predict(X_test)
    y_proba = model.predict_proba(X_test)[:, 1]

    metrics = {
        "Accuracy" : accuracy_score(y_test, y_pred),
        "Precision": precision_score(y_test, y_pred, zero_division=0),
        "Recall"   : recall_score(y_test, y_pred, zero_division=0),
        "F1-Score" : f1_score(y_test, y_pred, zero_division=0),
        "ROC-AUC"  : roc_auc_score(y_test, y_proba),
    }

    print(f"\n{'═'*55}")
    print(f"  {name}  —  Evaluation Metrics")
    print(f"{'═'*55}")
    for k, v in metrics.items():
        print(f"  {k:<12}: {v*100:.2f}%" if k != "ROC-AUC" else f"  {k:<12}: {v:.4f}")
    print(f"\n  Classification Report:\n")
    print(classification_report(y_test, y_pred, target_names=["Not Readmitted", "Readmitted"]))

    cm   = confusion_matrix(y_test, y_pred)
    fig, ax = plt.subplots(figsize=(5, 4))
    sns.heatmap(
        cm, annot=True, fmt="d", cmap="Blues",
        xticklabels=["Not Readmitted", "Readmitted"],
        yticklabels=["Not Readmitted", "Readmitted"],
        ax=ax,
    )
    ax.set_title(f"Confusion Matrix — {name}", fontsize=13, fontweight="bold")
    ax.set_xlabel("Predicted Label")
    ax.set_ylabel("True Label")
    plt.tight_layout()
    safe_name = name.lower().replace(" ", "_")
    fig.savefig(f"confusion_matrix_{safe_name}.png", dpi=150)
    plt.close(fig)
    print(f"  📊  Confusion matrix saved → confusion_matrix_{safe_name}.png")

    return metrics


def main():
    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(f"Dataset not found at '{DATA_PATH}'. Run 'python generate_dataset.py' first.")

    df = pd.read_csv(DATA_PATH)
    print(f"✅  Loaded dataset: {df.shape[0]} rows × {df.shape[1]} columns")

    X = df[FEATURE_COLS].values
    y = df[TARGET_COL].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=SEED, stratify=y
    )
    print(f"    Train set: {X_train.shape[0]} samples | Test set: {X_test.shape[0]} samples")

    print("\n🔄  Applying SMOTE to balance training set …")
    smote = SMOTE(random_state=SEED)
    X_train_res, y_train_res = smote.fit_resample(X_train, y_train)

    print("\n⚙️   Fitting StandardScaler …")
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train_res)
    X_test_scaled  = scaler.transform(X_test)

    print("\n🌲  Training Random Forest Classifier …")
    rf_model = RandomForestClassifier(
        n_estimators=400,
        max_depth=14,
        min_samples_split=4,
        class_weight="balanced",
        random_state=SEED,
        n_jobs=-1,
    )
    rf_model.fit(X_train_scaled, y_train_res)
    evaluate_model("Random Forest", rf_model, X_test_scaled, y_test)

    print("\n⚡  Training High-Precision XGBoost Classifier …")
    xgb_model = XGBClassifier(
        n_estimators=500,
        max_depth=7,
        learning_rate=0.03,
        subsample=0.88,
        colsample_bytree=0.88,
        eval_metric="logloss",
        random_state=SEED,
        n_jobs=-1,
    )
    xgb_model.fit(
        X_train_scaled, y_train_res,
        eval_set=[(X_test_scaled, y_test)],
        verbose=False,
    )
    xgb_metrics = evaluate_model("XGBoost", xgb_model, X_test_scaled, y_test)

    # Feature Importance Plot
    importances = xgb_model.feature_importances_
    feat_df = (
        pd.DataFrame({"Feature": FEATURE_COLS, "Importance": importances})
        .sort_values("Importance", ascending=False)
    )
    fig, ax = plt.subplots(figsize=(9, 6))
    ax.barh(feat_df["Feature"][::-1], feat_df["Importance"][::-1], color="#38bdf8")
    ax.set_xlabel("Feature Importance Score")
    ax.set_title("XGBoost — 16 Clinical Feature Importances (25,000 Records)", fontsize=13, fontweight="bold")
    plt.tight_layout()
    fig.savefig("feature_importance_xgboost.png", dpi=150)
    plt.close(fig)
    print("\n  📊  Feature importance plot saved → feature_importance_xgboost.png")

    joblib.dump(xgb_model, MODEL_PATH)
    joblib.dump(scaler,    SCALER_PATH)
    print(f"\n✅  XGBoost model saved  → {MODEL_PATH}")
    print(f"✅  StandardScaler saved → {SCALER_PATH}")
    print(f"\n🎯  Final XGBoost Accuracy on 5,000 Test Records: {xgb_metrics['Accuracy']*100:.2f}%")
    print(f"🎯  Final XGBoost ROC-AUC on 5,000 Test Records:  {xgb_metrics['ROC-AUC']:.4f}\n")


if __name__ == "__main__":
    main()
