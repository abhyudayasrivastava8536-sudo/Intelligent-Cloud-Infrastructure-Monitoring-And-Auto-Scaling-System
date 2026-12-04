# CloudWatch Monitoring & Alarms Guide (`monitoring/`)

## 1. Metrics Configuration
- **EC2 (`AWS/EC2`):** `CPUUtilization`, `NetworkIn`, `NetworkOut` (5-minute Basic Monitoring).
- **ALB (`AWS/ApplicationELB`):** `RequestCount`, `TargetResponseTime`, `HealthyHostCount`, `UnHealthyHostCount`.

## 2. Read-Only IAM User for Backend API
1. Create IAM user `cloudwatch-reader` in AWS Console.
2. Attach read-only policies: `CloudWatchReadOnlyAccess`, `AmazonEC2ReadOnlyAccess`, `AutoScalingReadOnlyAccess`.
3. Generate an access key and store `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` in `backend/.env` locally.

## 3. CloudWatch Alarms & Thresholds
| Metric / Condition | Action / Alert |
| :--- | :--- |
| `CPUUtilization > 70%` | Trigger High CPU Alarm + Scale-out policy + SNS notification |
| `CPUUtilization < 30%` | Evaluate Scale-in policy after cooldown |
| `UnHealthyHostCount >= 1` | Trigger Unhealthy Instance Alarm + SNS notification |

---

## Phase 2: CloudWatch Alarms & SNS Notifications

> **Status: Phase 2 / Upcoming Features (Planned — Not Yet Implemented or Provisioned)**  
> The alarm definitions and Amazon SNS notification workflow below represent upcoming Phase 2 enhancements. They are **not** provisioned in `infra/cloudformation-template.yaml` and are **not** active live infrastructure at this stage.

### 1. Planned CloudWatch Alarms
| Alarm Name | Namespace & Metric | Threshold Condition | Evaluation & Purpose |
| :--- | :--- | :--- | :--- |
| **`HighCPUAlarm`** | `AWS/EC2` — `CPUUtilization` (`Average`) | `> 70%` | Triggers when sustained high CPU load occurs across Auto Scaling Group instances (`300s` Basic Monitoring period), alerting the team and complementing scale-out actions. |
| **`LowCPUAlarm`** | `AWS/EC2` — `CPUUtilization` (`Average`) | `< 30%` | Triggers during sustained low-traffic windows (`300s` period over consecutive intervals), confirming scale-in readiness and identifying potential over-provisioning. |
| **`UnHealthyHostAlarm`** | `AWS/ApplicationELB` — `UnHealthyHostCount` (`Maximum`) | `>= 1` | Triggers immediately (`60s` ALB period) whenever at least one registered EC2 target fails `/health` checks in the Target Group. |

### 2. How CloudWatch Alarms Work
1. **Metric Collection:** CloudWatch continuously collects datapoints for a configured metric, namespace, statistic (`Average`, `Maximum`), and period (`300s` for EC2 Basic Monitoring, `60s` for ALB).
2. **Threshold Evaluation:** On each evaluation period, CloudWatch compares the observed statistic against the defined threshold (for example, `CPUUtilization > 70%`) across a specified number of evaluation periods (`EvaluationPeriods` / `DatapointsToAlarm`).
3. **Alarm States:**
   - **`OK`:** Metric values are within the normal operating range.
   - **`ALARM`:** Metric values breach the threshold for the required number of datapoints.
   - **`INSUFFICIENT_DATA`:** Waiting for initial datapoints after deployment or missing metric samples.
4. **State Transition Actions:** When an alarm transitions into `ALARM` (or recovers back to `OK`), CloudWatch automatically invokes configured actions such as publishing to an Amazon SNS topic or triggering an Auto Scaling policy. Once provisioned in AWS, `backend/src/aws-data.js` (`DescribeAlarmsCommand`) will also surface these live alarm states on `/api/alerts`.

### 3. How SNS Email Notifications Work
1. **Create an SNS Topic:** In **Amazon SNS -> Topics**, create a Standard topic (e.g., `cloud-monitor-alerts`) in `ap-south-1`.
2. **Subscribe Team Emails:** Add team email addresses under **Subscriptions -> Create subscription** using protocol **`Email`** and the topic ARN.
3. **Confirm Subscription:** Each recipient must click the **Confirm subscription** link sent by AWS Notifications before emails can be delivered.
4. **Attach SNS to CloudWatch Alarms:** In each CloudWatch alarm's **Notification** settings, select the `cloud-monitor-alerts` SNS topic for the **`In alarm`** state (and optionally **`OK`** for recovery notices).

### 4. How Alarms Notify the Team When Infrastructure Needs Attention
- **Immediate Incident Visibility:** Instead of manually watching the CloudWatch Console or React dashboard, engineers receive automated emails within seconds/minutes of an `ALARM` state change, including the alarm name, region, timestamp, threshold breached, and current metric value.
- **Proactive Bottleneck & Failover Response:** `HighCPUAlarm` warns the team of heavy traffic spikes so they can verify ASG scale-out (`2 -> 4`), while `UnHealthyHostAlarm` alerts the team immediately if an EC2 instance fails `/health` checks even while the ALB routes around it.
- **Cost & Capacity Governance:** `LowCPUAlarm` notifies the team when traffic drops below `30%`, helping confirm scale-in behavior and preventing unnecessary AWS runtime charges.
