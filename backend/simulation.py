import asyncio
from sqlalchemy.orm import Session
from backend.database import SessionLocal
from backend.models_db import SystemState, Hospital, Area, TransferOrder
import random
from datetime import datetime

async def disaster_simulation():
    while True:
        await asyncio.sleep(2) # Run every 2 seconds
        
        db: Session = SessionLocal()
        try:
            state = db.query(SystemState).first()
            if not state or not state.is_active:
                continue
            
            # 1. Update Hospital Occupancy & Oxygen
            hospitals = db.query(Hospital).all()
            total_inflow = 0
            
            for h in hospitals:
                # Severity 1-5 multiplier
                inflow = random.randint(0, state.severity * 2) 
                total_inflow += inflow
                
                # Add patients
                h.current_occupancy = min(h.total_beds, h.current_occupancy + inflow)
                
                # Some patients need ICU and Blood
                if random.random() < 0.2 * state.severity:
                    icu_need = random.randint(0, 2)
                    h.current_icu = min(h.icu_beds, h.current_icu + icu_need)
                    h.blood_inventory = max(0, h.blood_inventory - random.randint(1, 5 * state.severity))
                
                # Update oxygen usage
                h.oxygen_usage = min(h.oxygen_capacity, h.current_occupancy * random.uniform(0.5, 1.5))
                
                # Random discharges to prevent locking up immediately
                if random.random() < 0.3:
                    h.current_occupancy = max(0, h.current_occupancy - random.randint(0, 3))
                    h.current_icu = max(0, h.current_icu - random.randint(0, 1))

            # --- Resource Logistics Auto-Balancer ---
            for h_def in hospitals:
                 blood_ratio = h_def.blood_inventory / h_def.blood_capacity
                 if blood_ratio < 0.2: # Deficit
                     # Find surplus
                     best_donor = None
                     highest_ratio = 0
                     for h_sur in hospitals:
                         if h_sur.id != h_def.id:
                             sur_ratio = h_sur.blood_inventory / h_sur.blood_capacity
                             if sur_ratio > 0.5 and sur_ratio > highest_ratio:
                                 highest_ratio = sur_ratio
                                 best_donor = h_sur
                     
                     if best_donor:
                         transfer_amount = int(best_donor.blood_inventory * 0.2) # take 20%
                         best_donor.blood_inventory -= transfer_amount
                         h_def.blood_inventory += transfer_amount
                         
                         order = TransferOrder(
                             from_hospital_id=best_donor.id,
                             from_hospital_name=best_donor.name,
                             to_hospital_id=h_def.id,
                             to_hospital_name=h_def.name,
                             resource_type="O-Negative Blood",
                             amount=transfer_amount,
                             status="Dispatched"
                         )
                         db.add(order)
            
            # 2. Update Outbreak Clusters
            areas = db.query(Area).all()
            for a in areas:
                if state.scenario == "Pandemic":
                    a.fever_count += random.randint(0, state.severity * 5)
                elif state.scenario == "Flood":
                    a.diarrhea_count += random.randint(0, state.severity * 3)
            
            # Update system state KPIs
            state.incoming_patients_per_minute = total_inflow * 30 # Extrapolate to minute
            state.last_updated = datetime.utcnow()
            
            # Calculate active alerts
            alerts = 0
            for h in hospitals:
                if h.current_occupancy / h.total_beds > 0.9:
                    alerts += 1
            state.active_alerts = alerts
            
            db.commit()
            
        except Exception as e:
            db.rollback()
            print(f"Simulation Error: {e}")
        finally:
            db.close()
