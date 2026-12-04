# AWS CloudWatch Monitoring & Dashboard Verification Checklist

This checklist covers live AWS CloudWatch verification for the **Intelligent Cloud Infrastructure Monitoring and Auto-Scaling System** (`AWS/EC2` and `AWS/ApplicationELB`) in region `ap-south-1` (Mumbai), aligned with `monitoring/metrics-config.json` and `backend/src/aws-data.js`.

> **Cost Warning — Do NOT Enable Paid 1-Minute Detailed Monitoring:**  
> Keep EC2 **Basic Monitoring (5-minute intervals)** enabled (free tier). **Do NOT** enable 1-minute Detailed Monitoring on EC2 instances or in the Launch Template (`Monitoring.Enabled` must remain `false` in `infra/cloudformation-template.yaml`), as Detailed Monitoring incurs additional per-instance/per-metric AWS charges.

---

## 1. Open the AWS CloudWatch Console

1. Sign in to the [AWS Management Console](https://console.aws.amazon.com/).
2. Confirm the top-right region selector is set to **Asia Pacific (Mumbai) `ap-south-1`** (matching `AWS_REGION` in `backend/.env`).
3. In the top search bar, search for **CloudWatch** and open **CloudWatch**.
4. In the left navigation pane, expand **Metrics** and select **All metrics**.

---

## 2. Verify EC2 Metrics (`AWS/EC2` — Basic Monitoring, 5-Minute Intervals)

### A. Monitor `CPUUtilization`
1. Under **All metrics -> Browse**, select **EC2** -> **Per-Instance Metrics**.
2. Filter by your active EC2 Instance IDs (the same IDs stored in `EC2_INSTANCE_IDS` in `backend/.env`, e.g. `i-xxxxxxxxxxxxxxxxx`).
3. Select the checkbox for **`CPUUtilization`** for each running instance in `cloud-monitor-asg`.
4. Open the **Graphed metrics** tab and configure:
   - **Statistic:** `Average`
   - **Period:** `5 Minutes` (`300` seconds)
5. Confirm datapoints appear at 5-minute intervals (note: after a fresh EC2 launch, allow 5–10 minutes for the first Basic Monitoring datapoint to appear).

### B. Monitor `NetworkIn` and `NetworkOut`
1. In **EC2 -> Per-Instance Metrics**, select **`NetworkIn`** and **`NetworkOut`** for the same `InstanceId` values.
2. Under **Graphed metrics**, set:
   - **Statistic:** `Average`
   - **Period:** `5 Minutes` (`300` seconds)
3. Verify that `NetworkIn` (bytes received by the instance) and `NetworkOut` (bytes sent by the instance) rise proportionally when traffic hits the ALB.

### C. Confirm Basic Monitoring (No Paid Detailed Monitoring)
1. Open **EC2 -> Instances**, select each instance, and click the **Monitoring** tab.
2. Confirm **Manage detailed monitoring** is **Disabled** (unchecked).
3. In CloudWatch **Graphed metrics**, ensure **Period** is set to **`5 Minutes`** (`300s`). Setting `1 Minute` on EC2 Basic Monitoring produces sparse/missing points because AWS emits free EC2 metrics every 5 minutes.

---

## 3. Identify `ALB_DIMENSION` and `TARGET_GROUP_ARN` for `backend/.env`

### A. Find `ALB_DIMENSION` (`app/<name>/<id>`)
Use any of the following methods:
1. **CloudFormation Outputs (Fastest):**
   - Open **CloudFormation -> Stacks -> `cloud-monitor-demo` -> Outputs**.
   - Copy the `AlbDimension` value (format: `app/cloud-monitor-alb/<16-char-id>`).
2. **EC2 Console (Load Balancers):**
   - Open **EC2 -> Load Balancing -> Load Balancers** and select `cloud-monitor-alb`.
   - Copy the **ARN** under **Details**:
     `arn:aws:elasticloadbalancing:ap-south-1:<account-id>:loadbalancer/app/<name>/<id>`
   - Extract only the suffix after `loadbalancer/`:
     `app/<name>/<id>` (for example, `app/cloud-monitor-alb/a1b2c3d4e5f6g7h8`).
3. **CloudWatch Console:**
   - Under **All metrics -> ApplicationELB -> Per AppELB Metrics**, inspect the **LoadBalancer** column, which displays `app/<name>/<id>`.

### B. Identify `TARGET_GROUP_ARN`
1. **CloudFormation Outputs:**
   - Open **CloudFormation -> Stacks -> `cloud-monitor-demo` -> Outputs** and copy `TargetGroupArn`.
2. **EC2 Console (Target Groups):**
   - Open **EC2 -> Load Balancing -> Target Groups** and select `cloud-monitor-tg`.
   - In the **Details** summary card, copy the full **ARN**:
     `arn:aws:elasticloadbalancing:ap-south-1:<account-id>:targetgroup/cloud-monitor-tg/<id>`
   - Paste this full ARN into `TARGET_GROUP_ARN` in `backend/.env` (used by `DescribeTargetHealthCommand` in `backend/src/aws-data.js`).
   - For CloudWatch console filtering, the `TargetGroup` dimension uses the suffix `targetgroup/<name>/<id>`.

---

## 4. Monitor `AWS/ApplicationELB` Metrics

In **CloudWatch -> Metrics -> All metrics**, choose **ApplicationELB**:

| Metric | CloudWatch Metric Category | Dimensions | Statistic | Period | Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `RequestCount` | Per AppELB Metrics | `LoadBalancer` (`app/<name>/<id>`) | `Sum` | `1 Minute` (`60s`) | Total HTTP requests processed by ALB |
| `TargetResponseTime` | Per AppELB Metrics | `LoadBalancer` (`app/<name>/<id>`) | `Average` | `1 Minute` (`60s`) | Target latency in seconds (backend multiplies by `1000` for ms) |
| `HealthyHostCount` | Per AppELB, per TG Metrics | `LoadBalancer` + `TargetGroup` | `Minimum` | `1 Minute` (`60s`) | Minimum healthy EC2 targets registered in `cloud-monitor-tg` |
| `UnHealthyHostCount` | Per AppELB, per TG Metrics | `LoadBalancer` + `TargetGroup` | `Maximum` | `1 Minute` (`60s`) | Maximum unhealthy EC2 targets failing `/health` checks |

**Verification steps:**
1. Generate traffic to `http://<ALB_DNS>/` (refresh in browser or run the baseline test script).
2. Confirm **`RequestCount`** (`Sum`, `1 Minute`) increases above `0`.
3. Confirm **`TargetResponseTime`** (`Average`, `1 Minute`) reports low latency (typically `< 0.1s` on `/` and higher on `/work`).
4. Confirm **`HealthyHostCount`** equals `2` (or current ASG capacity) and **`UnHealthyHostCount`** equals `0`.

---

## 5. Verify ALB Failover When One EC2 Instance Becomes Unhealthy

The sample target app (`infra/sample-app/server.js`) exposes `/health` (returns `200` when healthy, `503` when unhealthy) and `/toggle-health` to simulate an instance failure safely.

1. **Confirm initial healthy baseline:**
   - Open **EC2 -> Target Groups -> `cloud-monitor-tg` -> Targets** and verify both instances show **Status: `healthy`**.
   - Open `http://<ALB_DNS>/` repeatedly and verify alternating hostnames from both instances.
2. **Mark one instance unhealthy:**
   - Call `http://<ALB_DNS>/toggle-health` once (or SSH into one EC2 instance and run `curl http://localhost:3000/toggle-health` or `sudo systemctl stop ec2-target-app`).
   - Wait **30–45 seconds** (Target Group health check interval is `15s` with `UnhealthyThresholdCount: 2` in `infra/cloudformation-template.yaml`).
3. **Verify Target Group & CloudWatch detection:**
   - Refresh **Target Groups -> `cloud-monitor-tg` -> Targets**: one target transitions to **`unhealthy`**.
   - In **CloudWatch -> ApplicationELB -> Per AppELB, per TG Metrics**, confirm **`HealthyHostCount`** drops from `2` to `1` and **`UnHealthyHostCount`** increases from `0` to `1`.
   - Call `GET http://localhost:5000/api/instances` (with `USE_MOCK=false`) and confirm `healthy: 1`, `unhealthy: 1`.
4. **Verify user traffic failover:**
   - Send 6–10 consecutive requests to `http://<ALB_DNS>/`.
   - Confirm every request returns `HTTP 200` from the **remaining healthy instance** with zero `502`/`503` errors routed to users.
5. **Restore health:**
   - Wait for Auto Scaling ELB health check replacement or re-enable `/health` on the instance (if using `/toggle-health` directly on `localhost:3000`), and verify `HealthyHostCount` returns to `2` and `UnHealthyHostCount` returns to `0`.

---

## 6. Session-Specific Verification Steps

### A. December 3 Testing Verification (Integration & Load Test Window)
Complete these checks during the December 3 integration testing session:

- [ ] **IAM & Credentials Check:** Confirm IAM user `cloudwatch-reader` uses `monitoring/iam-readonly-policy.json` (read-only access only, no admin/write permissions) and keys are stored only in local untracked `backend/.env`.
- [ ] **Stack & Env Wiring:** Deploy `infra/cloudformation-template.yaml`, copy `AlbDimension`, `TargetGroupArn`, `AutoScalingGroupName`, and `EC2_INSTANCE_IDS` into `backend/.env`, and set `USE_MOCK=false`.
- [ ] **Backend Live API Check:** Start backend (`npm start` in `backend/`) and verify:
  - `GET http://localhost:5000/api/health` returns `{"status":"ok","mode":"live"}`.
  - `GET http://localhost:5000/api/instances`, `/api/metrics`, `/api/scaling-events`, and `/api/alerts` return live AWS data without `AccessDeniedException`.
- [ ] **Basic Monitoring Confirmation:** Confirm EC2 Detailed Monitoring is **Disabled** and CloudWatch `CPUUtilization`, `NetworkIn`, and `NetworkOut` populate at 5-minute (`300s`) intervals.
- [ ] **Load Test Correlation:** Run baseline (`testing/run-baseline-test.ps1` or `.sh`) and `/work` CPU stress test; confirm `RequestCount` spikes in CloudWatch `AWS/ApplicationELB`, `CPUUtilization` exceeds `70%`, and ASG scales out (`2 -> 3..4`) then back in (`-> 2`).
- [ ] **Failover Confirmation:** Execute Section 5 failover test and verify `HealthyHostCount` / `UnHealthyHostCount` updates on both CloudWatch and the React dashboard.
- [ ] **Mandatory Post-Test Cleanup:** Delete the `cloud-monitor-demo` CloudFormation stack immediately after December 3 testing completes, reset `USE_MOCK=true` in `backend/.env`, and verify 0 running EC2s and 0 ALBs.

### B. December 5 Presentation Verification (Live Demo Runbook)
Complete these checks on December 5 (**45–60 minutes before grading**):

- [ ] **Fresh Pre-Demo Deploy:** Deploy `infra/cloudformation-template.yaml` 45–60 minutes before the presentation so EC2 5-minute Basic Monitoring datapoints are populated before going on stage.
- [ ] **Update Demo Laptop `backend/.env`:** Paste the new session's `EC2_INSTANCE_IDS`, `ALB_DIMENSION`, `TARGET_GROUP_ARN`, and `AUTO_SCALING_GROUP_NAME` with `USE_MOCK=false`.
- [ ] **Pre-Demo Smoke Check (15 minutes before):**
  - Open `http://localhost:5000/api/health` -> verify `{"status":"ok","mode":"live"}`.
  - Open `http://localhost:5173` -> verify `2 / 2` healthy instances, live CPU chart, and request counts render cleanly.
  - Pre-open AWS Console tabs (already zoomed to `ap-south-1`):
    1. **CloudWatch -> Metrics** showing `CPUUtilization` (`5m`) and `RequestCount` / `HealthyHostCount` (`1m`).
    2. **EC2 -> Target Groups -> `cloud-monitor-tg` -> Targets** showing `2 healthy`.
    3. **IAM -> Users -> `cloudwatch-reader`** showing the read-only policy.
- [ ] **Offline Fallback Ready:** If presentation Wi-Fi fails, switch `USE_MOCK=true` in `backend/.env` and restart backend so the dashboard remains functional in deterministic mock mode.
- [ ] **Mandatory Post-Presentation Teardown:** Immediately after Q&A finishes, delete the `cloud-monitor-demo` CloudFormation stack, verify 0 running EC2 instances and 0 ALBs in `ap-south-1`, and check **AWS Billing -> Bills** 1 hour later.
