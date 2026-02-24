# MEDAIGENCY AI 

Real-Time Disaster Health Command System Prototype.

## Setup Instructions

### 1. Backend (FastAPI + Python)

1. Navigate to the root directory `MEDAIGENCY AI`
2. Activate the virtual environment:
   ```bash
   .\venv\Scripts\activate
   ```
3. Start the backend server (run this from the root `MEDAIGENCY AI` folder):
   ```bash
   uvicorn backend.main:app --reload
   ```
   The backend will run on `http://127.0.0.1:8000`.

### 2. Frontend (React + Vite)

1. Open a new terminal.
2. Navigate to the `frontend` directory:
   ```bash
   cd "MEDAIGENCY AI/frontend"
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
   The frontend will be available at `http://localhost:5173`.

### Usage
- Open the frontend in your browser.
- Select a disaster scenario and severity.
- Click "Start Simulation" to activate live data generation, predictive models, and routing logic.
