# InstaMed

Find medicines in nearby medical stores and send pickup reservation requests to chemists.

## Tech Stack
- **Frontend:** React 19, Vite 6, Tailwind CSS v4, React Router, Leaflet + OpenStreetMap
- **Backend:** FastAPI, SQLAlchemy 2.x, GeoAlchemy2, Alembic, PyJWT, bcrypt, httpx
- **Database:** PostgreSQL 16 + PostGIS (`ST_DWithin` / `ST_Distance`) + `pg_trgm` fuzzy search
- **Email:** Brevo REST API (with automatic console-log fallback when `BREVO_API_KEY` is blank)
- **Hosting:** Vercel (frontend), Render (backend), Neon (database)

## Local Development Setup

### 1. Start PostgreSQL + PostGIS
```powershell
docker compose up -d
```

### 2. Backend Setup (`backend/`)
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
alembic upgrade head
python -m scripts.seed
uvicorn app.main:app --reload --port 8000
```
- Health check: `http://localhost:8000/health`
- DB & extension check: `http://localhost:8000/health/db`
- Interactive Swagger docs: `http://localhost:8000/docs`

### 3. Frontend Setup (`frontend/`)
```powershell
cd frontend
npm install
npm run dev
```
- App: `http://localhost:5173`

### Seeded Demo Accounts
Password for freshly seeded accounts: `DemoPass123!`
- **Customer:** `customer@instamed.app`
- **Chemist 1:** `chemist1@instamed.app` (*Verma Medical Store*, ~0.67 km)
- **Chemist 2:** `chemist2@instamed.app` (*CityCare Pharmacy*, ~2.03 km)
- **Chemist 3:** `chemist3@instamed.app` (*GreenCross Chemists*, ~4.78 km)

## Running Tests
From `backend/` with `.venv` active (and Docker DB running):
```powershell
pytest -v
```

## Production Deployment Guide

### 1. Database — Neon
1. Create a Neon PostgreSQL project.
2. Run in Neon SQL Editor:
   ```sql
   CREATE EXTENSION IF NOT EXISTS postgis;
   CREATE EXTENSION IF NOT EXISTS pg_trgm;
   ```
3. Copy the SQLAlchemy psycopg connection string (`postgresql+psycopg://USER:PASS@HOST/DB?sslmode=require`).

### 2. Email — Brevo
1. Verify your sender email address in Brevo.
2. Generate an API key and keep it **only** in the backend environment (`BREVO_API_KEY`, `EMAIL_SENDER`).

### 3. Backend — Render
- **Root Directory:** `backend`
- **Build Command:** `pip install -r requirements.txt && alembic upgrade head && python -m scripts.seed --no-demo`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Environment Variables:**
  - `DATABASE_URL` — Neon connection string
  - `JWT_SECRET` — long random string
  - `FRONTEND_URL` — your Vercel URL (comma-separated if allowing multiple origins)
  - `BREVO_API_KEY` — Brevo API key
  - `EMAIL_SENDER` — verified Brevo sender address

### 4. Frontend — Vercel
- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variable:** `VITE_API_URL=https://your-render-service.onrender.com`
- `frontend/vercel.json` is already included for SPA route rewrites.

## Deferred Post-v1 Features
- Admin shop verification (`VerifyShops`)
- Chemist nearby demand analytics (`Demand`)
- Phone OTP login, shop opening hours, automatic order expiry, native mobile app, ML refill prediction
