from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime
from datetime import datetime
from backend.database import Base

class Hospital(Base):
    __tablename__ = "hospitals"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    lat = Column(Float)
    lng = Column(Float)
    total_beds = Column(Integer)
    icu_beds = Column(Integer)
    oxygen_capacity = Column(Float)
    blood_capacity = Column(Integer, default=500) # Units of O-Negative
    current_occupancy = Column(Integer, default=0)
    current_icu = Column(Integer, default=0)
    oxygen_usage = Column(Float, default=0.0)
    blood_inventory = Column(Integer, default=500)

class TransferOrder(Base):
    __tablename__ = "transfer_orders"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    from_hospital_id = Column(Integer)
    from_hospital_name = Column(String)
    to_hospital_id = Column(Integer)
    to_hospital_name = Column(String)
    resource_type = Column(String) # "Blood" or "Oxygen"
    amount = Column(Float)
    status = Column(String, default="In Transit")

class SystemState(Base):
    __tablename__ = "system_state"

    id = Column(Integer, primary_key=True, index=True)
    is_active = Column(Boolean, default=False)
    scenario = Column(String, default="None")
    severity = Column(Integer, default=1)
    incoming_patients_per_minute = Column(Integer, default=0)
    active_alerts = Column(Integer, default=0)
    ambulances_available = Column(Integer, default=50)
    last_updated = Column(DateTime, default=datetime.utcnow)

class Area(Base):
    __tablename__ = "areas"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    lat = Column(Float)
    lng = Column(Float)
    population = Column(Integer)
    fever_count = Column(Integer, default=0)
    diarrhea_count = Column(Integer, default=0)
    rash_count = Column(Integer, default=0)
