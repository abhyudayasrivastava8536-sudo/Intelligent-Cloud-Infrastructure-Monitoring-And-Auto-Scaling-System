# Load Testing & Experiments Guide (`testing/`)

Replace `<ALB_URL>` with the Application Load Balancer DNS name.

## Experiment 1: Normal Traffic
Measure baseline response time, CPU utilization, and active instance count (`2`):
```bash
npx autocannon -c 10 -d 60 <ALB_URL>/
```

## Experiment 2: Increased Traffic (Scale-Out Verification)
Generate controlled CPU load to verify CloudWatch alarm triggers and Auto Scaling launches additional instances:
```bash
npx autocannon -c 50 -d 180 <ALB_URL>/work
```

## Experiment 3: Traffic Decrease (Scale-In Verification)
Stop the load generator, wait for the configured cooldown period, and verify Auto Scaling terminates extra instances back to minimum capacity (`2`).

## Results to Record
For each experiment, record:
1. Average & P95 Response Time (ms)
2. Average & Peak CPU Utilization (%)
3. Active Healthy Instance Count
4. CloudWatch Alarm & Auto Scaling Activity timestamps
