import pandas as pd
import numpy as np
import os
import joblib
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.linear_model import LogisticRegression

def ensure_dir(directory):
    if not os.path.exists(directory):
        os.makedirs(directory)

ensure_dir('models')

print("Training Hospital Overload Predictor...")
# 1. Hospital Overload Predictor
inflow_df = pd.read_csv('data/inflow_history.csv')
X_overload = inflow_df[['total_beds', 'icu_beds', 'oxygen_capacity', 'current_occupancy', 'current_icu', 'inflow_trend']]
y_overload_occ = inflow_df['future_occupancy']
y_overload_risk = inflow_df['risk_label']

overload_regressor = RandomForestRegressor(n_estimators=50, max_depth=10, random_state=42)
overload_regressor.fit(X_overload, y_overload_occ)

overload_classifier = RandomForestClassifier(n_estimators=50, max_depth=10, random_state=42)
overload_classifier.fit(X_overload, y_overload_risk)

joblib.dump(overload_regressor, 'models/overload_regressor.joblib')
joblib.dump(overload_classifier, 'models/overload_classifier.joblib')
print("Saved models/overload_regressor.joblib & models/overload_classifier.joblib")


print("Training Patient Triage AI...")
# 2. Patient Triage AI
triage_df = pd.read_csv('data/patients_train.csv')
X_triage = triage_df[['age', 'spo2', 'heart_rate', 'bp_systolic', 'symptom_score']]
y_triage_crit = triage_df['criticality_score']
y_triage_cat = triage_df['category']

triage_regressor = RandomForestRegressor(n_estimators=50, max_depth=10, random_state=42)
triage_regressor.fit(X_triage, y_triage_crit)

triage_classifier = LogisticRegression(max_iter=1000)
triage_classifier.fit(X_triage, y_triage_cat)

joblib.dump(triage_regressor, 'models/triage_regressor.joblib')
joblib.dump(triage_classifier, 'models/triage_classifier.joblib')
print("Saved models/triage_regressor.joblib & models/triage_classifier.joblib")


print("Training Outbreak Early Warning AI...")
# 3. Outbreak Early Warning AI
outbreak_df = pd.read_csv('data/outbreak_train.csv')
X_outbreak = outbreak_df[['rainfall', 'fever_count', 'diarrhea_count', 'rash_count', 'disaster_type']]
y_outbreak_risk = outbreak_df['risk_level']
y_outbreak_disease = outbreak_df['expected_disease']

outbreak_risk_model = RandomForestClassifier(n_estimators=50, random_state=42)
outbreak_risk_model.fit(X_outbreak, y_outbreak_risk)

outbreak_disease_model = RandomForestClassifier(n_estimators=50, random_state=42)
outbreak_disease_model.fit(X_outbreak, y_outbreak_disease)

joblib.dump(outbreak_risk_model, 'models/outbreak_risk_model.joblib')
joblib.dump(outbreak_disease_model, 'models/outbreak_disease_model.joblib')
print("Saved models/outbreak_risk_model.joblib & models/outbreak_disease_model.joblib")

print("All models trained and saved successfully.")
