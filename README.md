# Fluxora — Smart Street Light Control

Web dashboard for monitoring and controlling a network of smart street lights
(STM32F407 + LoRa SX1276/RFM95 + lux sensor + ultrasonic presence sensor +
LED-driver current sensor). Built against a mock data simulator first; the
ingestion layer is a swappable module so real LoRa gateway data can be wired
in later without touching routes, services, or the frontend.

## Stack

- **Frontend**: React 19 + Vite + TypeScript, Leaflet (map), Recharts (charts), Socket.IO client
- **Backend**: Node.js + Express, Socket.IO, JWT auth (Admin / Viewer roles)
- **Database**: PostgreSQL
- **Deploy**: Vercel (frontend) + Railway (backend)

## Project layout

```
backend/    Express API, Socket.IO server, ingestion (mock + future MQTT/HTTP), Postgres schema
frontend/   React + Vite dashboard (map view, per-light detail panel, auth)
```

## Local development

### 1. Start Postgres

```bash
docker compose up -d postgres
```

This runs Postgres on **localhost:5433** (not 5432 — remapped to avoid clashing
with any Postgres you already have running locally) and auto-applies
`backend/database/schema.sql` on first boot.

### 2. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run migrate   # idempotent — safe to re-run any time
npm run seed       # wipes and reseeds 4 zones + 18 demo lights + admin/viewer users
npm run dev
```

Backend runs on `http://localhost:3001`. The mock simulator starts
automatically (`INGESTION_SOURCE=mock` in `.env`) and begins producing
realistic lux/current/presence readings and occasional faults within seconds.

Demo accounts (from the seed script):

| Username | Password   | Role   |
|----------|-----------|--------|
| admin    | admin123  | Admin (full control) |
| viewer   | viewer123 | Viewer (read-only)   |

### 3. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` and proxies `/api` and `/socket.io`
to the backend in dev (see `vite.config.ts`).

## Swapping mock data for real hardware later

`backend/ingestion/index.js` is the only module allowed to write sensor data
or emit live updates (`ingestReading`, `ingestFault`, `resolveFault`,
`ackCommand`). `backend/ingestion/mockSimulator.js` calls only those
functions today. To go live:

1. Implement `backend/ingestion/mqttReceiver.js` (or `httpGatewayReceiver.js`)
   to parse real gateway payloads, map them to a light via `lights.device_eui`,
   and call the same `ingestion/index.js` functions.
2. Set `INGESTION_SOURCE=mqtt` (or `http`) in the backend `.env`.

No changes are needed in routes, services, `realtime/socket.js`, or anywhere
in the frontend.

## Deployment

### Backend → Railway

`railway.json` builds `backend/Dockerfile` (context = repo root). Set these
environment variables on the Railway service:

- `DATABASE_URL` (Railway's managed Postgres connection string — or add a
  Postgres plugin and it's provided automatically)
- `DB_SSL=true` (Railway Postgres requires SSL)
- `JWT_SECRET` (a real secret, not the dev fallback)
- `CORS_ORIGIN` (your deployed Vercel frontend URL)
- `INGESTION_SOURCE=mock` until real hardware is wired up

The server runs `runSchemaUpdates()` on every boot, so the schema is applied
automatically on first deploy. Seed demo data once, manually, if you want a
populated demo environment:

```bash
railway run npm run seed --prefix backend
```

**Do not run `npm run seed` against a database with real hardware data** — it
truncates all tables.

### Frontend → Vercel

Root `vercel.json` builds from `frontend/` (`cd frontend && npm install && npm run build`,
output `frontend/dist`, SPA rewrite to `index.html`). Set these environment
variables on the Vercel project:

- `VITE_API_URL` — full URL to the Railway backend's API, e.g.
  `https://your-backend.up.railway.app/api` (there is no dev-proxy in
  production, unlike local dev)
- `VITE_SOCKET_URL` — the Railway backend's base URL, e.g.
  `https://your-backend.up.railway.app`

## What's built (milestone 1)

- Live map (color-coded pins: green on/healthy, gray off, red fault, yellow stale)
- Per-light detail panel: live readings, manual override (Admin only), fault history, 24h current-draw chart
- JWT auth with Admin / Viewer roles
- Mock data simulator with realistic day/night lux cycle, occasional faults, and occasional dropped/offline lights

Not yet built (next milestones): zone bulk actions UI, dedicated fault alerts
page, energy dashboard. The schema (`zones` table, `lights.zone_id`) is
already shaped so these don't require breaking changes.
