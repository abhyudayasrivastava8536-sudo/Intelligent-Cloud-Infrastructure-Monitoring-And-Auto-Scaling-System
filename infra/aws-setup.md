# AWS Infrastructure Click-by-Click Runbook (Dec 5 Presentation)

> **Zero-Bill Rule:** Do NOT leave EC2, ALB, or Auto Scaling running overnight. Deploy **45–60 minutes before** your Dec 5 presentation and delete everything right after grading.

---

## Step 1: Set $5 AWS Budget Alert (Do This First — Free)
1. Sign in to AWS Console $\rightarrow$ **Billing and Cost Management** $\rightarrow$ **Budgets** $\rightarrow$ **Create a budget**.
2. Choose **Use a template (simplified)** $\rightarrow$ **Zero spend budget** (or **Monthly cost budget** with `$5.00`).
3. Enter your email for alerts and click **Create budget**.

---

## Step 2: Fast Deploy Option — One-Step CloudFormation (Recommended)
Instead of creating every resource manually, upload `infra/cloudformation-template.yaml` in **AWS CloudFormation $\rightarrow$ Create stack (With new resources)**:
1. Select **Upload a template file** $\rightarrow$ choose `infra/cloudformation-template.yaml`.
2. Stack name: `cloud-monitor-demo`.
3. Select your **Default VPC**, pick **2 public subnets**, and choose `t3.micro` (or `t2.micro`).
4. Click **Next** $\rightarrow$ **Submit** (takes ~3–4 minutes).
5. Open the stack **Outputs** tab and copy:
   - `AlbUrl` $\rightarrow$ test in browser (refresh to see alternating hostnames)
   - `AlbDimension` $\rightarrow$ `ALB_DIMENSION` in `backend/.env`
   - `TargetGroupArn` $\rightarrow$ `TARGET_GROUP_ARN` in `backend/.env`
   - `AutoScalingGroupName` $\rightarrow$ `AUTO_SCALING_GROUP_NAME` in `backend/.env`
6. Copy the 2 launched EC2 Instance IDs from **EC2 $\rightarrow$ Instances** $\rightarrow$ `EC2_INSTANCE_IDS` in `backend/.env`.

---

## Step 3: Manual Console Setup (Alternative to CloudFormation)
1. **Security Groups (Default VPC only — NO NAT Gateway, NO Elastic IP):**
   - `alb-sg`: Inbound `HTTP (80)` from `0.0.0.0/0`.
   - `ec2-sg`: Inbound `TCP (3000)` from `alb-sg` and `SSH (22)` from My IP.
2. **Launch 2 Free-Tier EC2 Instances:**
   - AMI: Amazon Linux 2023 (`t2.micro` or `t3.micro`, 8 GB storage).
   - Network: Default VPC, public subnet, Auto-assign Public IP: **Enable**, Security Group: `ec2-sg`.
   - Monitoring: Keep **Basic monitoring (5-minute)** unchecked/free (do NOT enable Detailed Monitoring).
   - User data: Paste `infra/user-data.sh`.
3. **Target Group & Application Load Balancer:**
   - **Target Group:** Type `Instances`, HTTP port `3000`, Health check path `/health`, register both EC2 instances.
   - **ALB:** Internet-facing, Default VPC, 2 public subnets, Security Group `alb-sg`, Listener HTTP `80` $\rightarrow$ forward to Target Group.
4. **Auto Scaling Group (Required by `backend/src/aws-data.js`):**
   - Create a Launch Template with `infra/user-data.sh` and `ec2-sg`.
   - Create Auto Scaling Group (`cloud-monitor-asg`) attached to the Target Group with `Min: 2`, `Desired: 2`, `Max: 4`.

---

## Step 4: Create Read-Only IAM Key for Backend (`backend/.env`)
1. **IAM** $\rightarrow$ **Users** $\rightarrow$ **Create user** (`cloudwatch-reader`).
2. Attach inline policy from `infra/iam-backend-policy.json` (or `CloudWatchReadOnlyAccess`, `AmazonEC2ReadOnlyAccess`, `AutoScalingReadOnlyAccess`).
3. Create Access Key (**Application running outside AWS**) and send privately to the Backend / Demo Laptop owner (never commit to Git).
4. Set `USE_MOCK=false` in `backend/.env` on the demo laptop (keep `USE_MOCK=true` as instant offline fallback if Wi-Fi drops).

---

## Step 5: Mandatory Post-Presentation Teardown (Right After Grading)
- **If deployed via CloudFormation:** Open **CloudFormation** $\rightarrow$ select `cloud-monitor-demo` $\rightarrow$ click **Delete**. This removes the ASG, EC2s, ALB, Target Group, and Security Groups cleanly in one click.
- **If created manually:**
  1. Edit Auto Scaling Group `Min: 0, Desired: 0` $\rightarrow$ wait for instances to terminate $\rightarrow$ **Delete ASG**.
  2. **Delete Application Load Balancer** (ALBs charge hourly if left active).
  3. **Delete Target Group** and confirm all EC2 instances show **Terminated**.
  4. Check **AWS Billing $\rightarrow$ Bills** 1 hour later.
