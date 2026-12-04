# Integration, Testing & AWS Cleanup Checklist

Use this checklist before integration demos and evaluations to keep all five member modules (`frontend/`, `backend/`, `infra/`, `monitoring/`, `testing/`) synchronized, verified, and cost-safe.

---

## 1. GitHub Synchronization Instructions

- [ ] **Verify local git status before pulling:**
  ```bash
  git status
  ```
- [ ] **Sync with the latest `main` branch:**
  ```bash
  git checkout main
  git pull origin main
  ```
- [ ] **Create or update your feature branch from `main`:**
  ```bash
  git checkout -b <member-branch-name>
  # or if branch already exists:
  git merge main
  ```
- [ ] **Respect folder ownership boundaries:**
  - Member 1: `frontend/`
  - Member 2: `backend/`
  - Member 3: `infra/`
  - Member 4: `monitoring/`
  - Member 5: `testing/` (and coordinated root `README.md` updates)
- [ ] **Verify no secrets are staged before committing:**
  - Confirm `backend/.env` and any AWS access keys (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`) are **never** tracked by Git (`git status` must not show `.env`).
  - Only `backend/.env.example` should be committed.
- [ ] **Push branch and open/merge Pull Request to `main`:**
  ```bash
  git add <your-folder>
  git commit -m "<clear summary of changes>"
  git push -u origin <member-branch-name>
  ```
- [ ] **Re-pull `main` on the demo laptop after all PRs are merged:**
  ```bash
  git checkout main
  git pull origin main
  ```

---

## 2. Backend & Mock-Mode Testing (`USE_MOCK=true`)

Run these checks locally on one laptop without any AWS account or credentials.

- [ ] **Prepare local environment file:**
  - PowerShell: `Copy-Item backend/.env.example backend/.env`
  - Bash: `cp backend/.env.example backend/.env`
  - Confirm `backend/.env` contains `PORT=5000`, `FRONTEND_URL=http://localhost:5173`, and `USE_MOCK=true`.
- [ ] **Install dependencies and run backend unit tests:**
  ```bash
  cd backend
  npm install
  npm test
  ```
  - Confirm all tests in `backend/test/api.test.js` pass.
- [ ] **Start backend server:**
  ```bash
  cd backend
  npm start
  ```
  - Confirm console prints `Monitoring API listening on http://localhost:5000`.
- [ ] **Verify API contract endpoints in mock mode:**
  - `GET http://localhost:5000/api/health` returns `200` with `{"status":"ok","mode":"mock"}`.
  - `GET http://localhost:5000/api/instances` returns `total`, `healthy`, `unhealthy`, and `instances[]` (`id`, `name`, `status`, `az`).
  - `GET http://localhost:5000/api/metrics` returns `currentCpu`, `totalRequests`, `avgResponseTimeMs`, `cpu[]`, and `requests[]`.
  - `GET http://localhost:5000/api/scaling-events` returns an array of objects with `time`, `action`, `reason`, `instancesBefore`, `instancesAfter`.
  - `GET http://localhost:5000/api/alerts` returns an array of objects with `alarmName`, `state`, `threshold`, `updatedAt`.
- [ ] **Verify local EC2 sample app (optional local load test target):**
  ```bash
  cd infra/sample-app
  npm start
  ```
  - Run baseline script against `http://localhost:3000`:
    - Windows PowerShell: `.\testing\run-baseline-test.ps1 -TargetUrl http://localhost:3000`
    - Linux/macOS/Git Bash: `./testing/run-baseline-test.sh http://localhost:3000`
  - Confirm `/health` reports `healthy`, 6 requests to `/` print the server name, and `autocannon` (`-c 20 -d 60`) prints requests/sec, latency, and `errors=0`.

---

## 3. Frontend Testing (`http://localhost:5173`)

Keep the backend running on port `5000` before testing the frontend.

- [ ] **Install dependencies, lint, and build check:**
  ```bash
  cd frontend
  npm install
  npm run lint
  npm run build
  ```
- [ ] **Start Vite dev server:**
  ```bash
  cd frontend
  npm run dev
  ```
- [ ] **Verify dashboard UI in browser (`http://localhost:5173`):**
  - Page loads cleanly with no CORS errors or console errors (`FRONTEND_URL=http://localhost:5173`).
  - System health badge displays `Healthy` (not `Offline`), and API mode shows `mock`.
  - Active servers count shows `2 / 2` (or current simulated count) with availability zones (`ap-south-1a`, `ap-south-1b`).
  - CPU utilization card and time-series chart render without blank panels.
  - Auto-refresh (every 15 seconds) and manual **Refresh** button update the `lastUpdated` timestamp and charts.
- [ ] **Verify offline resilience:**
  - Stop backend briefly and confirm the dashboard transitions gracefully to an error/offline indicator without crashing. Restart backend and click **Refresh** to confirm recovery.

---

## 4. AWS Testing Checklist (Scheduled Demo / Test Window Only)

> **Zero-Bill Rule:** Deploy AWS infrastructure only for scheduled test/demo windows. Never leave EC2, ALB, or Auto Scaling running overnight.

### Pre-Flight Cost & Security Checks
- [ ] Confirm AWS `$5` Monthly Cost Budget / Zero-Spend Budget alert is active in **Billing and Cost Management -> Budgets**.
- [ ] Confirm architecture uses **Default VPC + 2 public subnets** with **NO NAT Gateway** and **NO idle Elastic IPs**.
- [ ] Confirm EC2 instances use free-tier eligible `t3.micro` or `t2.micro` with **Basic Monitoring (5-minute)** enabled (Detailed Monitoring disabled).
- [ ] Confirm Auto Scaling Group enforces `MinSize: 2`, `DesiredCapacity: 2`, and `MaxSize: 4`.

### Live Deployment & Verification
- [ ] Deploy `infra/cloudformation-template.yaml` (stack name e.g. `cloud-monitor-demo`) or follow manual steps in `infra/aws-setup.md`.
- [ ] Record outputs from CloudFormation / AWS Console locally (do not commit):
  - `<ALB_URL>` (`AlbUrl`)
  - `<ALB_DIMENSION>` (`AlbDimension`)
  - `<TARGET_GROUP_ARN>` (`TargetGroupArn`)
  - `<AUTO_SCALING_GROUP_NAME>` (`AutoScalingGroupName`)
  - `<EC2_INSTANCE_IDS>` (comma-separated running instance IDs)
- [ ] Confirm Target Group health checks pass (`/health` returns `200` for both initial EC2 targets).
- [ ] Update local `backend/.env` with read-only `cloudwatch-reader` IAM credentials (`infra/iam-backend-policy.json`) and set `USE_MOCK=false`.
- [ ] Restart backend and verify `GET http://localhost:5000/api/health` returns `{"status":"ok","mode":"live"}`.
- [ ] Open `http://localhost:5173` and verify live EC2 instances, metrics, scaling events, and alarms render on the dashboard.

### Controlled Load Testing Against `<ALB_URL>`
- [ ] **Experiment 1 — Baseline Load Test (60s, 20 connections):**
  - PowerShell: `.\testing\run-baseline-test.ps1 -TargetUrl <ALB_URL>`
  - Bash: `./testing/run-baseline-test.sh <ALB_URL>`
  - Confirm `/health` is `healthy`, 6 requests to `/` alternate across the 2 EC2 hostnames, and record requests/sec, avg/p97.5/p99 latency, and errors.
- [ ] **Experiment 2 — High-CPU Scale-Out Test (`/work`):**
  ```bash
  npx autocannon -c 50 -d 180 <ALB_URL>/work
  ```
  - Verify CloudWatch `CPUUtilization > 70%` triggers `HighCPUAlarm` and Auto Scaling scales out from `2` up to `<= 4` instances.
- [ ] **Experiment 3 — Scale-In Verification:**
  - Stop load generation, wait for the cooldown period, and verify ASG terminates extra instances back down to `min: 2`.
- [ ] Record all observed metrics in a local copy of the template in `testing/load-test.md`.

---

## 5. Mandatory AWS Cleanup Checklist (Immediately After Testing / Grading)

Complete every item below right after the test or presentation finishes:

- [ ] **CloudFormation deployments:**
  1. Open **AWS CloudFormation -> Stacks**.
  2. Select `cloud-monitor-demo` and click **Delete**.
  3. Wait until stack status reaches `DELETE_COMPLETE`.
- [ ] **Manual deployments (if not using CloudFormation):**
  1. Edit Auto Scaling Group -> set `Min: 0`, `Desired: 0` -> wait for all instances to terminate -> **Delete Auto Scaling Group**.
  2. Delete the **Application Load Balancer** (ALBs incur hourly charges if left running).
  3. Delete the **Target Group** and Launch Template.
  4. Delete custom Security Groups (`alb-sg`, `ec2-sg`) once detached.
- [ ] **Post-cleanup verification:**
  - Open **EC2 -> Instances** and confirm 0 instances are `running` or `pending` (all show `terminated`).
  - Open **EC2 -> Load Balancers** and confirm 0 ALBs remain.
  - Open **EC2 -> Elastic IPs** and **VPC -> NAT Gateways** and confirm 0 resources exist.
  - Reset `USE_MOCK=true` in local `backend/.env` and remove temporary AWS keys if no longer needed.
  - Check **AWS Billing and Cost Management -> Bills** 1 hour after teardown to confirm no unexpected ongoing charges.
