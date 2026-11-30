# Backend Integration Guidelines (`backend/`)

## Rules for `backend/` Development & Integration
1. **Directory Scope:** Only edit files inside `backend/`.
2. **Stack & Port:** Node.js + Express listening on `process.env.PORT || 5000`.
3. **CORS:** Allow requests from `process.env.FRONTEND_URL || "http://localhost:5173"`.
4. **Offline Mock & Live AWS Toggle:**
   - Read `USE_MOCK` from `.env` (`true` by default).
   - When `USE_MOCK=true`, return realistic sample JSON matching root `AGENTS.md`.
   - When `USE_MOCK=false`, query AWS CloudWatch (`@aws-sdk/client-cloudwatch`), ELB (`@aws-sdk/client-elastic-load-balancing-v2`), and Auto Scaling (`@aws-sdk/client-auto-scaling`) using `monitoring/metrics-config.json`. Fall back safely if an AWS API call fails.
5. **Required Endpoints (Exact Schema in root `AGENTS.md`):**
   - `GET /api/health`
   - `GET /api/instances`
   - `GET /api/metrics`
   - `GET /api/scaling-events`
   - `GET /api/alerts`
6. **Secrets:** Keep `.env.example` updated and never commit `.env` or AWS credentials.
