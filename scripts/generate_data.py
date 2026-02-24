import pandas as pd
import numpy as np
import os
from datetime import datetime, timedelta
import random

def ensure_dir(directory):
    if not os.path.exists(directory):
        os.makedirs(directory)

ensure_dir('data')

# 1. Generate hospitals.csv
hospitals = [
    {'id': 1, 'name': 'City General Hospital', 'lat': 40.7128, 'lng': -74.0060, 'total_beds': 500, 'icu_beds': 50, 'oxygen_capacity': 1000},
    {'id': 2, 'name': 'Mercy Medical Center', 'lat': 40.7282, 'lng': -73.9942, 'total_beds': 300, 'icu_beds': 30, 'oxygen_capacity': 600},
    {'id': 3, 'name': 'Westside trauma Base', 'lat': 40.7484, 'lng': -73.9857, 'total_beds': 400, 'icu_beds': 40, 'oxygen_capacity': 800},
    {'id': 4, 'name': 'East Clinic', 'lat': 40.7306, 'lng': -73.9352, 'total_beds': 150, 'icu_beds': 15, 'oxygen_capacity': 300},
    {'id': 5, 'name': 'North Shore Hospital', 'lat': 40.7600, 'lng': -73.9800, 'total_beds': 600, 'icu_beds': 60, 'oxygen_capacity': 1200}
]
pd.DataFrame(hospitals).to_csv('data/hospitals.csv', index=False)
print("Generated data/hospitals.csv")

# 2. Generate areas.csv
areas = [
    {'id': 1, 'name': 'Downtown', 'lat': 40.7128, 'lng': -74.0060, 'population': 100000},
    {'id': 2, 'name': 'Westside', 'lat': 40.7484, 'lng': -73.9857, 'population': 80000},
    {'id': 3, 'name': 'Eastside', 'lat': 40.7306, 'lng': -73.9352, 'population': 120000},
    {'id': 4, 'name': 'Uptown', 'lat': 40.7600, 'lng': -73.9800, 'population': 150000}
]
pd.DataFrame(areas).to_csv('data/areas.csv', index=False)
print("Generated data/areas.csv")

# 3. Generate inflow_history.csv (for overload prediction training)
# Predict occupancy (next 6 hours) based on current capacity and inflow
data_points = []
for h in hospitals:
    for i in range(1000): # 1000 samples per hospital
        current_occupancy = random.randint(int(h['total_beds'] * 0.4), int(h['total_beds']))
        current_icu = random.randint(int(h['icu_beds'] * 0.3), h['icu_beds'])
        # Trend: patients arriving per hour
        inflow_trend = random.randint(0, 50)
        
        # Calculate future occupancy (naive physics + random)
        future_occupancy = current_occupancy + (inflow_trend * 6) - random.randint(10, 50)
        future_occupancy = max(0, min(h['total_beds'], future_occupancy))
        
        # Risk label
        occupancy_ratio = future_occupancy / h['total_beds']
        if occupancy_ratio > 0.9:
            risk = 2 # Critical
        elif occupancy_ratio > 0.75:
            risk = 1 # Medium
        else:
            risk = 0 # Low
            
        data_points.append({
            'hospital_id': h['id'],
            'total_beds': h['total_beds'],
            'icu_beds': h['icu_beds'],
            'oxygen_capacity': h['oxygen_capacity'],
            'current_occupancy': current_occupancy,
            'current_icu': current_icu,
            'inflow_trend': inflow_trend,
            'future_occupancy': future_occupancy,
            'risk_label': risk
        })
pd.DataFrame(data_points).to_csv('data/inflow_history.csv', index=False)
print("Generated data/inflow_history.csv")

# 4. Generate patients_train.csv (for Triage AI)
# Age, SpO2, Heart Rate, BP_systolic, Symptoms_score -> Criticality (0-100), Category (0=Normal, 1=Urgent, 2=Immediate)
triage_data = []
for _ in range(5000):
    age = random.randint(1, 90)
    spo2 = random.randint(70, 100)
    hr = random.randint(40, 180)
    bp = random.randint(70, 200) # Systolic
    symp_score = random.randint(0, 10) # 0=none, 10=severe multiple
    
    # Calculate synthetic "true" criticality
    crit = 0
    if spo2 < 90: crit += 40
    elif spo2 < 95: crit += 15
    if hr > 120 or hr < 50: crit += 20
    if bp < 90 or bp > 160: crit += 20
    crit += symp_score * 2
    if age > 65: crit += 5
    
    crit = min(100, crit)
    
    if crit >= 60: cat = 2 # Immediate
    elif crit >= 30: cat = 1 # Urgent
    else: cat = 0 # Normal
    
    triage_data.append({
        'age': age,
        'spo2': spo2,
        'heart_rate': hr,
        'bp_systolic': bp,
        'symptom_score': symp_score,
        'criticality_score': crit,
        'category': cat
    })
pd.DataFrame(triage_data).to_csv('data/patients_train.csv', index=False)
print("Generated data/patients_train.csv")


# 5. Generate outbreak_train.csv (for Early Warning System)
# Rainfall, Fever_count, Diarrhea_count, Rash_count, Disaster_type(0=Earthquake, 1=Flood, 2=Pandemic) -> Risk(0,1,2), Disease(0=None, 1=Cholera, 2=Dengue, 3=Resp)
outbreak_data = []
for _ in range(2000):
    rainfall = random.uniform(0, 300) # mm
    disaster_type = random.choice([0, 1, 2])
    
    fever = random.randint(0, 500)
    diarrhea = random.randint(0, 300)
    rash = random.randint(0, 100)
    
    disease = 0
    risk = 0
    
    # Simple logic to generate synthetic truth
    if disaster_type == 1 and rainfall > 150 and diarrhea > 100:
        disease = 1 # Cholera
        risk = 2 if diarrhea > 200 else 1
    elif rainfall > 50 and fever > 100 and rash > 20:
        disease = 2 # Dengue
        risk = 2 if fever > 300 else 1
    elif disaster_type == 2 and fever > 200:
        disease = 3 # Resp
        risk = 2 if fever > 400 else 1
        
    outbreak_data.append({
        'rainfall': rainfall,
        'fever_count': fever,
        'diarrhea_count': diarrhea,
        'rash_count': rash,
        'disaster_type': disaster_type,
        'risk_level': risk,
        'expected_disease': disease
    })

pd.DataFrame(outbreak_data).to_csv('data/outbreak_train.csv', index=False)
print("Generated data/outbreak_train.csv")
print("All data generation complete.")
