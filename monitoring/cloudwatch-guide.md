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
