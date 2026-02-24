from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import asyncio
import pandas as pd
from backend.database import engine, Base, SessionLocal
from backend.models_db import Hospital, Area, SystemState
from backend.routes import router
from backend.simulation import disaster_simulation

# Create DB tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="MEDAIGENCY AI - Disaster Health Command Center")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all for hackathon
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api")

# Seed Data if Empty
def seed_data():
    db = SessionLocal()
    if db.query(Hospital).count() == 0:
        try:
            h_df = pd.read_csv('data/hospitals.csv')
            for _, row in h_df.iterrows():
                h = Hospital(
                    name=row['name'],
                    lat=row['lat'],
                    lng=row['lng'],
                    total_beds=row['total_beds'],
                    icu_beds=row['icu_beds'],
                    oxygen_capacity=row['oxygen_capacity']
                )
                db.add(h)
            db.commit()
            print("Hospitals seeded.")
        except Exception as e:
            print(f"Error seeding hospitals: {e}")
            
    if db.query(Area).count() == 0:
        try:
            a_df = pd.read_csv('data/areas.csv')
            for _, row in a_df.iterrows():
                a = Area(
                    name=row['name'],
                    lat=row['lat'],
                    lng=row['lng'],
                    population=row['population']
                )
                db.add(a)
            db.commit()
            print("Areas seeded.")
        except Exception as e:
            print(f"Error seeding areas: {e}")
            
    if db.query(SystemState).count() == 0:
        state = SystemState()
        db.add(state)
        db.commit()
        
    db.close()

@app.on_event("startup")
async def startup_event():
    seed_data()
    asyncio.create_task(disaster_simulation())
    print("Backend initialized.")
