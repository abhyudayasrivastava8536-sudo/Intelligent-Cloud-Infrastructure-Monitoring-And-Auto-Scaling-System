# Project Architecture & Integration Contract

Follow these engineering rules across all team branches so `frontend/`, `backend/`, `infra/`, `monitoring/`, and `testing/` integrate without conflicts.

## 1. Directory Ownership
- `frontend/` — Member 1 (React.js + Vite, port `5173`)
- `backend/` — Member 2 (Node.js + Express, port `5000`)
- `infra/` — Member 3 (EC2 sample app, ALB, Auto Scaling configs)
- `monitoring/` — Member 4 (CloudWatch metrics, alarms, IAM read-only setup)
- `testing/` — Member 5 (Load tests and experiment documentation)

Do not modify files outside your assigned directory unless coordinating a shared contract change.

## 2. Backend <-> Frontend API Contract
- Backend runs on `http://localhost:5000` with CORS enabled for `http://localhost:5173`.
- Frontend reads base URL from `import.meta.env.VITE_API_URL || "http://localhost:5000"`.

### `GET /api/health`
```json
{ "status": "ok", "mode": "mock" }
```
(`mode` is `"mock"` when `USE_MOCK=true`, or `"live"` when `USE_MOCK=false`.)

### `GET /api/instances`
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

### `GET /api/metrics`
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

### `GET /api/scaling-events`
```json
[
  {
    "time": "2026-12-03T10:15:00Z",
    "action": "SCALE_OUT",
    "reason": "CPUUtilization > 70%",
    "instancesBefore": 2,
    "instancesAfter": 3
  }
]
```

### `GET /api/alerts`
```json
[
  {
    "alarmName": "HighCPUAlarm",
    "state": "OK",
    "threshold": "> 70%",
    "updatedAt": "2026-12-03T10:15:00Z"
  }
]
```

## 3. AWS Cost & Security Rules
- Keep `USE_MOCK=true` during offline UI/API development.
- Do not commit `.env` files, AWS access keys, or database credentials. Commit only `.env.example`.
- Enforce minimum and maximum instance limits in Auto Scaling (`min: 2`, `max: 4`), never provision NAT Gateways or idle Elastic IPs, and stop/delete test ALB and EC2 resources after test sessions.
