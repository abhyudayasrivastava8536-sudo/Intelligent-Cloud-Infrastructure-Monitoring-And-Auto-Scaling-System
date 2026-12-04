# Intelligent Cloud Infrastructure Monitoring and Auto-Scaling System

Final Year Major Project — Cloud infrastructure monitoring, load balancing, and automatic scaling using React.js, Node.js/Express, AWS EC2, Application Load Balancer (ALB), Auto Scaling, and CloudWatch.

## Project Modules
1. **Cloud Resource Monitoring (`monitoring/`):** AWS CloudWatch metrics (CPU utilization, network traffic, request count, instance health, response time).
2. **Load Balancing (`infra/`):** AWS Application Load Balancer distributing traffic across healthy EC2 instances.
3. **Automatic Scaling (`infra/`):** AWS Auto Scaling Group with target tracking / step scaling policies, cooldowns, and min/max instance limits.
4. **Monitoring Dashboard (`frontend/`):** React.js dashboard for live metrics, active instances, traffic, scaling events, and alerts.
5. **Alerts & Reports (`backend/`, `monitoring/`):** CloudWatch Alarms, SNS notifications, and performance reports.

## Team Folder Ownership
| Folder | Responsibility |
| :--- | :--- |
| `frontend/` | Member 1 — React.js Monitoring Dashboard (`http://localhost:5173`) |
| `backend/` | Member 2 — Node.js + Express REST API & AWS SDK integration (`http://localhost:5000`) |
| `infra/` | Member 3 — Sample EC2 service, ALB, and Auto Scaling configuration |
| `monitoring/` | Member 4 — CloudWatch metric specs, IAM read-only policy, and alarm configs |
| `testing/` | Member 5 — Load testing scripts, experiment reports, and documentation |

## Run Frontend & Backend on One Laptop (Exact Commands)

Prerequisites: **Node.js (LTS)** and **npm** installed.

1. **Pull the latest `main` branch:**
   ```bash
   git pull origin main
   ```

2. **Create `backend/.env` from the example template (run once from the repository root):**
   - **Windows PowerShell:**
     ```powershell
     Copy-Item backend\.env.example backend\.env
     ```
   - **macOS / Linux / Git Bash:**
     ```bash
     cp backend/.env.example backend/.env
     ```
   `backend/.env` defaults to `PORT=5000`, `FRONTEND_URL=http://localhost:5173`, and `USE_MOCK=true` for offline development without AWS credentials. (Set `USE_MOCK=false` with valid read-only AWS credentials only during live AWS sessions.)

3. **Terminal 1 — Start the Backend API (`http://localhost:5000`):**
   ```bash
   cd backend
   npm install
   npm test
   npm start
   ```
   Verify it is running by opening `http://localhost:5000/api/health` (returns `{"status":"ok","mode":"mock"}`).

4. **Terminal 2 — Start the Frontend Dashboard (`http://localhost:5173`):**
   Open a second terminal at the repository root and run:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173` in your browser. (Optionally set `VITE_API_URL=http://localhost:5000` in `frontend/.env` if running the backend on a different host/port.)

5. **Optional Terminal 3 — Local Sample Target App & Load Testing (`testing/`):**
   To run the baseline load test locally against the sample target app:
   ```bash
   cd infra/sample-app
   npm start
   ```
   Then, in another terminal at the repository root:
   - **Windows PowerShell:**
     ```powershell
     .\testing\run-baseline-test.ps1 -TargetUrl http://localhost:3000
     ```
   - **macOS / Linux / Git Bash:**
     ```bash
     chmod +x testing/run-baseline-test.sh
     ./testing/run-baseline-test.sh http://localhost:3000
     ```
   See `testing/integration-checklist.md` for full integration/AWS cleanup steps and `testing/presentation-outline.md` for the 8-slide team presentation plan.

## Adding Collaborators
1. Go to repository **Settings** $\rightarrow$ **Collaborators**.
2. Click **Add people** and invite team members by GitHub username or email.
