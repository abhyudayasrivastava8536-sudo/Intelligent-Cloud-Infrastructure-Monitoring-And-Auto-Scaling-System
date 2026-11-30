# AWS Infrastructure Setup Guide (`infra/`)

## 1. Cost Control Setup
1. Open **AWS Billing and Cost Management** $\rightarrow$ **Budgets** $\rightarrow$ create a `$5` monthly budget alert.
2. Deploy EC2 and ALB in **Default VPC Public Subnets** only (avoid NAT Gateways and unattached Elastic IPs).
3. Keep EC2 instances on free **5-minute Basic Monitoring**.
4. Stop EC2 instances and delete the ALB between test sessions when idle.

## 2. EC2 & Application Load Balancer (ALB)
1. Launch 2 `t2.micro` / `t3.micro` EC2 instances (8 GB storage) with Node.js installed.
2. Security Group inbound rules: `SSH (22)` from your IP, `TCP (3000)` from the ALB Security Group.
3. Deploy `infra/sample-app/server.js` on both instances (`PORT=3000`, `SERVER_NAME="Server 1"` / `"Server 2"`).
4. Create a **Target Group** (HTTP, port `3000`, health check path `/health`) and register both EC2 instances.
5. Create an Internet-facing **Application Load Balancer** (HTTP port `80` forwarding to the Target Group) and verify round-robin responses across both servers.

## 3. Auto Scaling Group (ASG)
1. Create a **Launch Template** from the configured EC2 AMI.
2. Create an **Auto Scaling Group** attached to the ALB Target Group:
   - Minimum capacity: `2`
   - Desired capacity: `2`
   - Maximum capacity: `4`
3. Configure scaling policies with cooldowns and evaluation periods:
   - Scale-out when `CPUUtilization > 70%`
   - Maintain capacity at `40% – 60%`
   - Scale-in when `CPUUtilization < 30%`
