---
trigger: always_on
---
# Shared Project Rules

## Project

Intelligent Cloud Infrastructure Monitoring and Auto-Scaling System. The stack is React with Vite, Node.js with Express, and AWS EC2, Application Load Balancer (ALB), Auto Scaling, and CloudWatch.

## Folder ownership

- `frontend/` — Member 1: React dashboard, port `5173`.
- `backend/` — Member 2: Node.js/Express API, port `5000`.
- `infra/` — Member 3: EC2 sample app, ALB, and Auto Scaling configuration.
- `monitoring/` — Member 4: CloudWatch metrics, alarms, and read-only IAM setup.
- `testing/` — Member 5: load tests and experiment documentation.

Work only in your assigned folder unless coordinating a shared contract change. Keep changes compatible with the API contract below and root `AGENTS.md`.

## Backend and frontend contract

The backend runs at `http://localhost:5000` with CORS enabled for `http://localhost:5173`. The frontend reads its base URL from `import.meta.env.VITE_API_URL || "http://localhost:5000"`.

- `GET /api/health` returns `{ "status": "ok", "mode": "mock" }`; `mode` is `"mock"` when `USE_MOCK=true` and `"live"` when `USE_MOCK=false`.
- `GET /api/instances` returns:

  ```json
  {
    "total": 2,
    "healthy": 2,
    "unhealthy": 0,
    "instances": [
      { "id": "i-001", "name": "Server 1", "status": "healthy", "az": "ap-south-1a" },
      { "id": "i-002", "name": "Server 2", "status": "healthy", "az": "ap-south-1b" }
    ]
  }
  ```

- `GET /api/metrics` returns:

  ```json
  {
    "currentCpu": 34.5,
    "totalRequests": 420,
    "avgResponseTimeMs": 118,
    "cpu": [
      { "time": "10:00", "value": 28.4 },
      { "time": "10:05", "value": 34.5 }
    ],
    "requests": [
      { "time": "10:00", "value": 180 },
      { "time": "10:05", "value": 240 }
    ]
  }
  ```

- `GET /api/scaling-events` returns an array of events with `time`, `action`, `reason`, `instancesBefore`, and `instancesAfter`.
- `GET /api/alerts` returns an array of alarms with `alarmName`, `state`, `threshold`, and `updatedAt`.

## Cost and security

- Keep `USE_MOCK=true` for offline development. Use only local, untracked `.env` files; commit `.env.example` instead. Never commit AWS keys or other credentials.
- Auto Scaling must enforce `min: 2` and `max: 4`.
- Do not provision NAT Gateways or idle Elastic IPs.
- Use CloudWatch Basic Monitoring at five-minute intervals; do not enable paid Detailed Monitoring.
- Start EC2/ALB resources only for scheduled test or demo sessions, and stop or delete test resources immediately afterward.
