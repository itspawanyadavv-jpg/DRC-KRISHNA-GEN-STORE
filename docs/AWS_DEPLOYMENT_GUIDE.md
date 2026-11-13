# AWS EC2 Deployment Guide for DRC Krishna Gen Store

This guide details how to deploy the **DRC Krishna Gen Store** onto an **Amazon Web Services (AWS) EC2 Linux instance** with Docker Compose.

---

## Architecture on AWS

```
                           INTERNET
                              │
                    ┌─────────┴─────────┐
                    │ AWS Security Group │ (Ports: 22, 80, 443, 3001, 8080)
                    └─────────┬─────────┘
                              │
             ┌────────────────┴────────────────┐
             │         AWS EC2 Instance        │
             │     Ubuntu 24.04 / t3.medium    │
             │                                 │
             │  ┌───────────────────────────┐  │
             │  │ customer-web (Nginx:80)   │  │ ──► http://<ec2-ip>/
             │  │   └─► Proxies /api to     │  │
             │  └─────────────┬─────────────┘  │
             │                │                │
             │  ┌─────────────▼─────────────┐  │
             │  │ owner-web (Nginx:3001)    │  │ ──► http://<ec2-ip>:3001/
             │  │   └─► Proxies /api to     │  │
             │  └─────────────┬─────────────┘  │
             │                │                │
             │  ┌─────────────▼─────────────┐  │
             │  │  backend (Spring Boot)    │  │ ──► http://<ec2-ip>:8080/api/health
             │  │        Port: 8080         │  │
             │  └─────────────┬─────────────┘  │
             │                │                │
             │  ┌─────────────▼─────────────┐  │
             │  │    db (MySQL 8.4)         │  │ (Internal port 3306)
             │  │  Persistent: db_data      │  │
             │  └───────────────────────────┘  │
             │                                 │
             │  Volume: uploads_data (/data)   │
             └─────────────────────────────────┘
```

---

## Method 1: Automated 1-Click Provisioning (via PowerShell)

Since your AWS CLI is already logged in, you can run the provisioning script directly from your computer:

```powershell
cd "d:\PROJECTS\RESUME PROJECTS\DRC MAIN\DRC"
.\provision-aws-ec2.ps1
```

This script will automatically:
1. Verify AWS IAM credentials.
2. Create an AWS Security Group `drc-store-sg` opening ports `22`, `80`, `443`, `3001`, and `8080`.
3. Generate and save an SSH key pair (`$HOME\.ssh\drc-ec2-key.pem`).
4. Find the latest official Ubuntu 24.04 LTS AMI in `ap-south-1` (Mumbai).
5. Launch a `t3.medium` EC2 instance with 30GB gp3 storage.
6. Display the public IP and the exact SSH command.

---

## Method 2: Manual Provisioning (via AWS Management Console)

If you prefer using the AWS Console:

1. Log in to [AWS Management Console](https://console.aws.amazon.com/ec2).
2. Select your preferred region (e.g., **ap-south-1** Mumbai).
3. Click **Launch Instance**:
   - **Name**: `drc-krishna-store`
   - **Application and OS Images**: **Ubuntu Server 24.04 LTS (HVM), SSD Volume Type (64-bit x86)**
   - **Instance type**: **t3.medium** (2 vCPU, 4 GiB memory — ideal for Spring Boot + MySQL + React)
   - **Key pair**: Select or create a new key pair (e.g. `drc-ec2-key.pem`) and download it.
   - **Network settings**:
     - Check **Allow SSH traffic from anywhere (0.0.0.0/0)**
     - Check **Allow HTTP traffic from the internet**
     - Check **Allow HTTPS traffic from the internet**
     - Under *Security Group Rules*, add custom TCP rules:
       - Port `3001` (TCP, Source: `0.0.0.0/0`) for **Owner Portal**
       - Port `8080` (TCP, Source: `0.0.0.0/0`) for **Backend Health Check**
   - **Configure Storage**: `30 GiB` gp3.
4. Click **Launch Instance**.

---

## Step 2: Connect to the EC2 Instance via SSH

Open PowerShell on your computer:

```powershell
ssh -i "$HOME\.ssh\drc-ec2-key.pem" ubuntu@<YOUR-EC2-PUBLIC-IP>
```

*(Note: On Ubuntu EC2 instances, the default SSH username is `ubuntu`)*.

---

## Step 3: Run the Automated Deployment Script

Once connected to the EC2 terminal, run:

```bash
git clone https://github.com/itspawanyadavv-jpg/DRC-KRISHNA-GEN-STORE.git
cd DRC-KRISHNA-GEN-STORE/DRC
chmod +x deploy-aws-ec2.sh
sudo ./deploy-aws-ec2.sh
```

**What the script does on the server:**
- Creates a **4GB swap space** so Maven and Docker builds compile cleanly.
- Installs **Docker CE** and Docker Compose plugin.
- Configures Linux firewall rules (UFW).
- Creates `.env` and generates fresh, cryptographically strong passwords for MySQL, JWT, and Admin.
- Detects the EC2 Public IP and configures `CORS_ALLOWED_ORIGINS`.
- Starts the entire stack: `docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d`.
- Waits for the Spring Boot health check to confirm healthy status.

---

## Step 4: Access Your Live Application

| Service | Access URL | Description |
|---|---|---|
| 🛍️ **Customer Store** | `http://<YOUR-EC2-PUBLIC-IP>/` (or `:3000`) | Customer storefront, catalog, cart, checkout |
| 👔 **Owner Admin Portal** | `http://<YOUR-EC2-PUBLIC-IP>:3001/` | Inventory management, orders dashboard |
| 🩺 **Backend Health** | `http://<YOUR-EC2-PUBLIC-IP>:8080/api/health` | Health check endpoint |

To retrieve your auto-generated Owner admin credentials:
```bash
grep -E 'ADMIN_EMAIL|ADMIN_PASSWORD' .env
```

---

## Maintenance & Common Operations

### View Running Containers
```bash
docker compose ps
```

### View Live Logs
```bash
docker compose logs -f
# Or specific service:
docker compose logs -f backend
```

### Pull Code Updates & Rebuild
```bash
git pull
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
```

### Restart Services
```bash
docker compose restart
```

### Database Backup
```bash
docker compose exec db mysqldump -u root -p$(grep DB_ROOT_PASSWORD .env | cut -d= -f2) genstore > backup-$(date +%F).sql
```

