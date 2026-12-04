# Project Presentation Outline (8 Slides)

**Project:** Intelligent Cloud Infrastructure Monitoring and Auto-Scaling System  
**Team:** 5 Members  
**Target Duration:** ~10–12 minutes (plus Q&A)

---

## Slide Allocation by Team Member

| Member | Assigned Folder | Presentation Slides & Ownership |
| :--- | :--- | :--- |
| **Member 1** | `frontend/` | Slide 5 (Monitoring Dashboard UI) + Live UI Walkthrough |
| **Member 2** | `backend/` | Slide 4 (Backend REST API, Contracts & Mock/Live Fallback) |
| **Member 3** | `infra/` | Slide 1 (Title & Motivation), Slide 3 (AWS Infrastructure: EC2, ALB & ASG), Slide 8 (Conclusion & Future Work) |
| **Member 4** | `monitoring/` | Slide 2 (System Architecture Overview), Slide 6 (CloudWatch Metrics, Alarms & Read-Only IAM) |
| **Member 5** | `testing/` | Slide 7 (Load Testing Experiments, Integration Verification & Cost-Safe Teardown) + Live Load Test Demo |

---

## 8-Slide Breakdown

### Slide 1 — Title, Problem Statement & Objectives
- **Presenter:** Member 3 (`infra/`)
- **Key Points:**
  - Project title and team roles across the 5 modules.
  - Problem: Manual server scaling leads to downtime during traffic spikes and wasted cloud spend during idle periods.
  - Objective: Build an end-to-end cloud monitoring, load-balanced, auto-scaling system with a real-time React + Express observability dashboard.

### Slide 2 — High-Level System Architecture & Data Flow
- **Presenter:** Member 4 (`monitoring/`)
- **Key Points:**
  - End-to-end architecture diagram:
    - Users / Load Generator $\rightarrow$ AWS Application Load Balancer (HTTP :80) $\rightarrow$ Auto Scaling Group (2–4 EC2 instances running Node target app on :3000).
    - EC2 & ALB emit metrics $\rightarrow$ Amazon CloudWatch (5-minute Basic Monitoring + Alarms).
    - Express Backend (`:5000`) queries CloudWatch, EC2 Target Health, and Auto Scaling via AWS SDK v3 (or serves deterministic mock simulation when `USE_MOCK=true`).
    - React Dashboard (`:5173`) polls `/api/*` every 15 seconds.
  - Strict API contract (`GET /api/health`, `/api/instances`, `/api/metrics`, `/api/scaling-events`, `/api/alerts`) enabling parallel team development.

### Slide 3 — Cloud Infrastructure: EC2 Target App, ALB & Auto Scaling (`infra/`)
- **Presenter:** Member 3 (`infra/`)
- **Key Points:**
  - Sample EC2 service (`infra/sample-app/server.js`) exposing `/`, `/health`, `/work` (controlled CPU load), and `/toggle-health`.
  - Application Load Balancer (`cloud-monitor-alb`) routing across 2 Availability Zones in the Default VPC with `/health` target checks.
  - Auto Scaling Group (`cloud-monitor-asg`) enforcing `Min: 2`, `Desired: 2`, `Max: 4` on free-tier `t3.micro`/`t2.micro` instances via `infra/cloudformation-template.yaml`.
  - Cost-control design: no NAT Gateways, no idle Elastic IPs, one-click CloudFormation deploy and teardown.

### Slide 4 — Backend Monitoring API & Resilience (`backend/`)
- **Presenter:** Member 2 (`backend/`)
- **Key Points:**
  - Node.js + Express REST API (`backend/src/server.js`) running on port `5000` with CORS configured for `http://localhost:5173`.
  - Dual-mode design (`USE_MOCK=true` vs `USE_MOCK=false`):
    - **Live mode (`aws-data.js`):** Queries `@aws-sdk/client-cloudwatch`, `@aws-sdk/client-auto-scaling`, and `@aws-sdk/client-elastic-load-balancing-v2`.
    - **Mock mode (`mock-data.js`):** Simulates CPU, memory, request volume, scaling events, and alarms—plus automatic fallback to mock data if AWS calls fail during a demo.
  - Automated API contract tests (`backend/test/api.test.js` via `npm test`).

### Slide 5 — Real-Time Monitoring Dashboard (`frontend/`)
- **Presenter:** Member 1 (`frontend/`)
- **Key Points:**
  - React + Vite + Tailwind CSS + Recharts dashboard on port `5173`.
  - Key UI components (`src/App.jsx`, `src/components/`):
    - Overall system health badge (`Healthy`, `Degraded`, `Offline`) and API mode indicator (`mock` / `live`).
    - KPI cards for CPU utilization, request volume, average response time, and healthy/total instances.
    - Interactive CPU utilization time-series chart and active instance list with Availability Zones.
  - Graceful partial-failure handling via `Promise.allSettled` in `src/services/api.js` and 15-second auto-refresh + manual refresh.

### Slide 6 — CloudWatch Monitoring, Alarms & IAM Security (`monitoring/`)
- **Presenter:** Member 4 (`monitoring/`)
- **Key Points:**
  - Metric configuration (`monitoring/metrics-config.json`):
    - EC2 (`AWS/EC2`, 300s period): `CPUUtilization`, `NetworkIn`, `NetworkOut`.
    - ALB (`AWS/ApplicationELB`, 60s period): `RequestCount`, `TargetResponseTime`, `HealthyHostCount`, `UnHealthyHostCount`.
  - Alarm thresholds (`monitoring/cloudwatch-guide.md`):
    - `CPUUtilization > 70%` $\rightarrow$ `HighCPUAlarm` + scale-out trigger.
    - `CPUUtilization < 30%` $\rightarrow$ scale-in evaluation after cooldown.
    - `UnHealthyHostCount >= 1` $\rightarrow$ unhealthy instance alert.
  - Least-privilege read-only IAM user (`cloudwatch-reader`) using `infra/iam-backend-policy.json`; secrets kept strictly in untracked local `.env`.

### Slide 7 — Load Testing, Experiments & Verification (`testing/`)
- **Presenter:** Member 5 (`testing/`)
- **Key Points:**
  - Automated baseline scripts (`testing/run-baseline-test.ps1` and `testing/run-baseline-test.sh`):
    1. Verify `/health` returns `200` (`healthy`).
    2. Send 6 requests to `/` to prove ALB round-robin distribution across EC2 server names.
    3. Execute `autocannon -c 20 -d 60` and report **requests/sec**, **latency (avg, p50, p97.5, p99, max)**, and **errors**.
  - Controlled experiments (`testing/load-test.md`):
    - Baseline normal load (`/`), CPU stress (`-c 50 -d 180` on `/work`) triggering scale-out (`2 -> 3..4`), and cooldown scale-in (`-> 2`).
  - Integration checklist & Zero-Bill AWS teardown verification (`testing/integration-checklist.md`).

### Slide 8 — Live Demo Summary, Challenges & Future Scope
- **Presenter:** Member 3 (`infra/`) *(with quick handoffs if doing live Q&A)*
- **Key Points:**
  - Live demo flow:
    1. Show dashboard (`http://localhost:5173`) connected to backend (`http://localhost:5000`).
    2. Show load-balanced EC2 target responses (`/` and `/health`) or baseline script output (with `USE_MOCK=true` offline fallback ready).
    3. Confirm post-demo CloudFormation stack deletion (`cloud-monitor-demo`).
  - Challenges solved: keeping AWS costs near zero (5-minute Basic Monitoring, no NAT Gateway), coordinating 5 parallel branches with a shared API contract.
  - Future enhancements: SNS email/Slack webhook alerts, predictive ML-based pre-scaling, multi-region failover, and persistent historical analytics.
