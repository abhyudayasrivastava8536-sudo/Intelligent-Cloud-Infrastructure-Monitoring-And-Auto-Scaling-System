# Frontend Integration Guidelines (`frontend/`)

## Rules for `frontend/` Development & Integration
1. **Directory Scope:** Only edit files inside `frontend/`.
2. **Stack & Port:** React.js + Vite on `http://localhost:5173`.
3. **API Base URL:** Read `import.meta.env.VITE_API_URL || "http://localhost:5000"`. Never hardcode production endpoints.
4. **Endpoints to Consume (see root `AGENTS.md`):**
   - `GET /api/health` — show live vs mock indicator badge.
   - `GET /api/instances` — display total/healthy/unhealthy counts and instance health table.
   - `GET /api/metrics` — display current CPU, total requests, average response time, and historical CPU/request charts.
   - `GET /api/scaling-events` — display scaling activity timeline.
   - `GET /api/alerts` — display active CloudWatch alarm states.
5. **Polling & Resilience:** Refresh metrics every 15–30 seconds and include a manual refresh button. Handle offline backend responses gracefully without crashing the UI.
