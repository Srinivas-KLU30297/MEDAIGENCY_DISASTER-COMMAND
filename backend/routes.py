from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel
import pandas as pd
import numpy as np
import joblib
import math

from backend.database import get_db
from backend.models_db import SystemState, Hospital, Area, TransferOrder

router = APIRouter()

# Load Models
try:
    overload_regressor = joblib.load('models/overload_regressor.joblib')
    overload_classifier = joblib.load('models/overload_classifier.joblib')
    triage_classifier = joblib.load('models/triage_classifier.joblib')
    outbreak_risk_model = joblib.load('models/outbreak_risk_model.joblib')
    outbreak_disease_model = joblib.load('models/outbreak_disease_model.joblib')
except Exception as e:
    print(f"Error loading models. Run training script first. {e}")

# Pydantic Schemas
class SystemStateUpdate(BaseModel):
    is_active: bool
    scenario: str
    severity: int

class TriageInput(BaseModel):
    age: int
    spo2: int
    heart_rate: int
    bp_systolic: int
    symptom_score: int
    
class RoutingInput(BaseModel):
    lat: float
    lng: float

# --- Disaster Control Center ---

@router.get("/state")
def get_system_state(db: Session = Depends(get_db)):
    state = db.query(SystemState).first()
    if not state:
        state = SystemState()
        db.add(state)
        db.commit()
        db.refresh(state)
    return state

@router.post("/state/update")
def update_system_state(update: SystemStateUpdate, db: Session = Depends(get_db)):
    state = db.query(SystemState).first()
    if not state:
        state = SystemState()
        db.add(state)
    
    state.is_active = update.is_active
    state.scenario = update.scenario
    state.severity = update.severity
    db.commit()
    return {"message": "State updated"}

@router.post("/state/reset")
def reset_system_state(db: Session = Depends(get_db)):
    state = db.query(SystemState).first()
    if state:
        state.is_active = False
        state.incoming_patients_per_minute = 0
        state.active_alerts = 0
        state.ambulances_available = 50
    
    # Reset Hospitals
    hospitals = db.query(Hospital).all()
    for h in hospitals:
        h.current_occupancy = 0
        h.current_icu = 0
        h.oxygen_usage = 0.0
        h.blood_inventory = h.blood_capacity
        
    # Clear transfer orders
    db.query(TransferOrder).delete()
        
    db.commit()
    return {"message": "Simulation reset"}

@router.get("/dashboard/kpis")
def get_kpis(db: Session = Depends(get_db)):
    state = db.query(SystemState).first()
    hospitals = db.query(Hospital).all()
    
    total_beds = sum([h.total_beds for h in hospitals])
    current_occupancy = sum([h.current_occupancy for h in hospitals])
    
    total_icu = sum([h.icu_beds for h in hospitals])
    current_icu = sum([h.current_icu for h in hospitals])
    
    total_oxygen = sum([h.oxygen_capacity for h in hospitals])
    current_oxygen = sum([h.oxygen_usage for h in hospitals])
    
    return {
        "scenario": state.scenario if state else "None",
        "severity": state.severity if state else 1,
        "is_active": state.is_active if state else False,
        "incoming_patients": state.incoming_patients_per_minute if state else 0,
        "icu_occupancy_pct": (current_icu / total_icu * 100) if total_icu > 0 else 0,
        "oxygen_usage_pct": (current_oxygen / total_oxygen * 100) if total_oxygen > 0 else 0,
        "beds_occupancy_pct": (current_occupancy / total_beds * 100) if total_beds > 0 else 0,
        "ambulances_available": state.ambulances_available if state else 50,
        "active_alerts": state.active_alerts if state else 0
    }

# --- Hospital Overload Prediction ---

@router.get("/hospitals/overload-prediction")
def get_hospital_predictions(db: Session = Depends(get_db)):
    hospitals = db.query(Hospital).all()
    state = db.query(SystemState).first()
    inflow_trend = state.incoming_patients_per_minute if state else 0
    
    results = []
    for h in hospitals:
        # Prepare input
        input_data = pd.DataFrame([{
            'total_beds': h.total_beds,
            'icu_beds': h.icu_beds,
            'oxygen_capacity': h.oxygen_capacity,
            'current_occupancy': h.current_occupancy,
            'current_icu': h.current_icu,
            'inflow_trend': inflow_trend
        }])
        
        pred_occ = max(0, int(overload_regressor.predict(input_data)[0]))
        pred_occ = min(pred_occ, h.total_beds)
        risk_level = int(overload_classifier.predict(input_data)[0])
        
        labels = {0: "Low", 1: "Medium", 2: "Critical"}
        
        results.append({
            "id": h.id,
            "name": h.name,
            "current_occupancy": h.current_occupancy,
            "total_beds": h.total_beds,
            "predicted_occupancy": pred_occ,
            "risk_label": labels.get(risk_level, "Unknown"),
            "is_critical": risk_level == 2
        })
        
    return results

# --- Smart Ambulance Routing ---
# Simple distance function
def haversine(lat1, lon1, lat2, lon2):
    R = 6371 # km
    dLat = math.radians(lat2 - lat1)
    dLon = math.radians(lon2 - lon1)
    lat1 = math.radians(lat1)
    lat2 = math.radians(lat2)
    a = math.sin(dLat/2) * math.sin(dLat/2) + \
        math.sin(dLon/2) * math.sin(dLon/2) * math.cos(lat1) * math.cos(lat2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    return R * c

@router.post("/ambulance/route")
def calculate_route(input_data: RoutingInput, db: Session = Depends(get_db)):
    hospitals = db.query(Hospital).all()
    state = db.query(SystemState).first()
    inflow_trend = state.incoming_patients_per_minute if state else 0
    
    best_hospital = None
    min_score = float('inf')
    routes = []
    
    for h in hospitals:
        dist_km = haversine(input_data.lat, input_data.lng, h.lat, h.lng)
        travel_time_min = dist_km * 2 # Assume average speed 30km/h => 2 min per km
        
        # Calculate overload penalty
        input_df = pd.DataFrame([{
            'total_beds': h.total_beds,
            'icu_beds': h.icu_beds,
            'oxygen_capacity': h.oxygen_capacity,
            'current_occupancy': h.current_occupancy,
            'current_icu': h.current_icu,
            'inflow_trend': inflow_trend
        }])
        pred_occ = overload_regressor.predict(input_df)[0]
        occupancy_ratio = pred_occ / h.total_beds
        
        overload_penalty = 0
        if occupancy_ratio > 0.9:
            overload_penalty = 50
        elif occupancy_ratio > 0.7:
            overload_penalty = 20
            
        score = travel_time_min + overload_penalty
        
        routes.append({
            "hospital_id": h.id,
            "name": h.name,
            "distance_km": round(dist_km, 2),
            "travel_time_min": int(travel_time_min),
            "score": score,
            "is_recommended": False
        })
        
        if score < min_score:
            min_score = score
            best_hospital = h.id
            
    for r in routes:
        if r["hospital_id"] == best_hospital:
            r["is_recommended"] = True
            
    # Sort by score
    routes.sort(key=lambda x: x["score"])
    return routes

# --- Patient Triage AI ---

@router.post("/triage")
def triage_patient(data: TriageInput):
    input_df = pd.DataFrame([data.dict()])
    cat_pred = int(triage_classifier.predict(input_df)[0])
    
    # Calculate synthetic score
    crit = 0
    if data.spo2 < 90: crit += 40
    elif data.spo2 < 95: crit += 15
    if data.heart_rate > 120 or data.heart_rate < 50: crit += 20
    if data.bp_systolic < 90 or data.bp_systolic > 160: crit += 20
    crit += data.symptom_score * 2
    if data.age > 65: crit += 5
    crit = min(100, crit)
    
    labels = {0: "Normal", 1: "Urgent", 2: "Immediate"}
    actions = {
        0: "Assign to general ward queue. Monitor vitals every 4 hours.",
        1: "Assign to supervised waiting area. Medical evaluation required within 1 hour.",
        2: "BYPASS QUEUE. Immediate ICU/Resuscitation transfer required. Alert trauma team."
    }
    
    return {
        "criticality_score": crit,
        "category": labels.get(cat_pred, "Unknown"),
        "recommended_action": actions.get(cat_pred, "Consult physician")
    }

# --- Outbreak Early Warning System ---

@router.get("/outbreak/warnings")
def get_outbreak_warnings(db: Session = Depends(get_db)):
    areas = db.query(Area).all()
    state = db.query(SystemState).first()
    
    disaster_map = {"Earthquake": 0, "Flood": 1, "Pandemic": 2, "None": -1}
    dtype = disaster_map.get(state.scenario if state else "None", -1)
    
    results = []
    # Simplified rainfall assumption (could be area-specific)
    rainfall = 200 if state and state.scenario == "Flood" else 20
    
    for a in areas:
        input_df = pd.DataFrame([{
            'rainfall': rainfall,
            'fever_count': a.fever_count,
            'diarrhea_count': a.diarrhea_count,
            'rash_count': a.rash_count,
            'disaster_type': max(0, dtype)
        }])
        
        risk = int(outbreak_risk_model.predict(input_df)[0])
        disease_id = int(outbreak_disease_model.predict(input_df)[0])
        
        risk_labels = {0: "Low", 1: "Medium", 2: "High"}
        disease_labels = {0: "None Detected", 1: "Cholera", 2: "Dengue", 3: "Respiratory Infection"}
        
        results.append({
            "area_id": a.id,
            "name": a.name,
            "risk_level": risk_labels.get(risk, "Low"),
            "likely_disease": disease_labels.get(disease_id, "None Detected"),
            "is_high_risk": risk == 2,
            "stats": {
                "fever": a.fever_count,
                "diarrhea": a.diarrhea_count,
                "rash": a.rash_count
            }
        })
        
    return results

# --- Resource Supply Chain Balancer ---

@router.get("/resources/balancer")
def get_resource_balancer(db: Session = Depends(get_db)):
    hospitals = db.query(Hospital).all()
    # Last 15 transfer orders
    orders = db.query(TransferOrder).order_by(TransferOrder.timestamp.desc()).limit(15).all()
    
    hospital_data = []
    for h in hospitals:
        blood_pct = (h.blood_inventory / h.blood_capacity * 100) if h.blood_capacity > 0 else 0
        oxygen_pct = (h.oxygen_usage / h.oxygen_capacity * 100) if h.oxygen_capacity > 0 else 0
        status = "Critical" if blood_pct < 20 else ("Low" if blood_pct < 50 else "OK")
        hospital_data.append({
            "id": h.id,
            "name": h.name,
            "blood_inventory": h.blood_inventory,
            "blood_capacity": h.blood_capacity,
            "blood_pct": round(blood_pct, 1),
            "oxygen_usage": round(h.oxygen_usage, 1),
            "oxygen_capacity": h.oxygen_capacity,
            "oxygen_pct": round(oxygen_pct, 1),
            "status": status
        })
    
    order_data = []
    for o in orders:
        order_data.append({
            "id": o.id,
            "timestamp": o.timestamp.strftime("%H:%M:%S"),
            "from": o.from_hospital_name,
            "to": o.to_hospital_name,
            "resource_type": o.resource_type,
            "amount": o.amount,
            "status": o.status
        })
    
    return {"hospitals": hospital_data, "transfer_orders": order_data}

# --- Multi-Agency Status Feed ---

@router.get("/agency/status-feed")
def get_agency_feed(db: Session = Depends(get_db)):
    state = db.query(SystemState).first()
    hospitals = db.query(Hospital).all()
    areas = db.query(Area).all()
    orders = db.query(TransferOrder).order_by(TransferOrder.timestamp.desc()).limit(5).all()
    
    total_beds = sum(h.total_beds for h in hospitals)
    current_occupancy = sum(h.current_occupancy for h in hospitals)
    critical_hospitals = [h.name for h in hospitals if h.total_beds > 0 and h.current_occupancy / h.total_beds > 0.9]
    
    feed = {
        "feed_version": "MEDAIGENCY-v1.0",
        "agency_id": "CITY-EMERGENCY-OPS",
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "disaster_status": {
            "active": state.is_active if state else False,
            "scenario": state.scenario if state else "None",
            "severity_level": state.severity if state else 0,
            "incoming_patients_per_min": state.incoming_patients_per_minute if state else 0,
            "active_alerts": state.active_alerts if state else 0,
            "ambulances_available": state.ambulances_available if state else 50
        },
        "hospital_network": {
            "total_hospitals": len(hospitals),
            "total_beds": total_beds,
            "beds_occupied": current_occupancy,
            "occupancy_pct": round(current_occupancy / total_beds * 100, 1) if total_beds > 0 else 0,
            "critical_facilities": critical_hospitals
        },
        "supply_chain": {
            "pending_transfers": len([o for o in orders if o.status == "Dispatched"]),
            "resources_in_transit": [
                {"from": o.from_hospital_name, "to": o.to_hospital_name,
                 "resource": o.resource_type, "units": o.amount}
                for o in orders
            ]
        },
        "bio_surveillance": {
            "monitored_sectors": len(areas),
            "active_risk_zones": sum(1 for a in areas if (a.fever_count + a.diarrhea_count + a.rash_count) > 100)
        }
    }
    return feed
