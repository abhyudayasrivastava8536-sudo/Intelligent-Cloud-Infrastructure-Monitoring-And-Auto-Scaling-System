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

## Quick Start (Local Development)
1. Pull the latest `main` branch:
   ```bash
   git pull origin main
   ```
2. Configure environment variables:
   ```bash
   cp backend/.env.example backend/.env
   ```
   Set `USE_MOCK=true` for offline UI/API development, or `USE_MOCK=false` with valid AWS credentials for live CloudWatch metrics.
3. Start the Backend API:
   ```bash
   cd backend
   npm install
   npm start
   ```
4. Start the Frontend Dashboard (in a second terminal):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
5. Open `http://localhost:5173`.

## Adding Collaborators
1. Go to repository **Settings** $\rightarrow$ **Collaborators**.
2. Click **Add people** and invite team members by GitHub username or email.
