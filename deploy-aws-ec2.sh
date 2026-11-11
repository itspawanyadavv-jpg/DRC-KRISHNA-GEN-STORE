#!/usr/bin/env bash
# ==============================================================================
# DRC Krishna Gen Store - AWS EC2 Setup & Deployment Script
# Target OS: Ubuntu 22.04 LTS / 24.04 LTS on AWS EC2 (t3.medium or t3.small with swap)
# Region recommendation: ap-south-1 (Mumbai)
# ==============================================================================

set -euo pipefail

echo "=========================================================="
echo " Starting DRC Krishna Gen Store deployment on AWS EC2     "
echo "=========================================================="

# 1. Ensure script is run with sudo or root
if [ "$EUID" -ne 0 ]; then
  echo "[-] Please run as root or with sudo: sudo ./deploy-aws-ec2.sh"
  exit 1
fi

ACTUAL_USER="${SUDO_USER:-$USER}"

# 2. Add 4GB Swap Space (Crucial for EC2 burstable instances during container builds)
if [ "$(swapon --show | wc -l)" -le 1 ]; then
  echo "[+] Setting up 4GB swap space..."
  fallocate -l 4G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=4096
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  if ! grep -q '/swapfile' /etc/fstab; then
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
  fi
  echo "[+] 4GB Swap file active."
else
  echo "[*] Swap space already present."
fi

# 3. Update packages and install Docker if not present
echo "[+] Updating system packages..."
apt-get update -y
apt-get install -y ca-certificates curl gnupg lsb-release git ufw openssl

if ! command -v docker &> /dev/null; then
  echo "[+] Installing Docker CE..."
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  chmod a+r /etc/apt/keyrings/docker.gpg

  echo \
    "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
    $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null

  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
  systemctl enable docker
  systemctl start docker
  usermod -aG docker "$ACTUAL_USER" || true
  echo "[+] Docker installed successfully."
else
  echo "[*] Docker is already installed."
fi

# 4. Configure Firewall (UFW)
echo "[+] Configuring UFW firewall rules..."
ufw allow 22/tcp comment 'SSH'
ufw allow 80/tcp comment 'HTTP - Customer Store'
ufw allow 443/tcp comment 'HTTPS'
ufw allow 3000/tcp comment 'Customer Store Alt'
ufw allow 3001/tcp comment 'Owner Portal'
ufw allow 8080/tcp comment 'Backend API'
ufw --force enable

# 5. Fetch Public IP (Try AWS IMDSv2 first, fallback to external lookup)
PUBLIC_IP=""
IMDS_TOKEN=$(curl -s -X PUT "http://169.254.169.254/latest/api/token" -H "X-aws-ec2-metadata-token-ttl-seconds: 60" 2>/dev/null || true)
if [ -n "$IMDS_TOKEN" ]; then
  PUBLIC_IP=$(curl -s -H "X-aws-ec2-metadata-token: $IMDS_TOKEN" "http://169.254.169.254/latest/meta-data/public-ipv4" 2>/dev/null || true)
fi

if [ -z "$PUBLIC_IP" ]; then
  PUBLIC_IP=$(curl -s https://api.ipify.org || hostname -I | awk '{print $1}')
fi
echo "[*] Detected EC2 Public IP: $PUBLIC_IP"

# 6. Initialize .env file
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [ ! -f .env ]; then
  echo "[+] Creating .env from .env.example..."
  cp .env.example .env

  # Generate random secure passwords
  RAND_DB_PASS=$(openssl rand -base64 16 | tr -dc 'a-zA-Z0-9' | head -c 16)
  RAND_ROOT_PASS=$(openssl rand -base64 20 | tr -dc 'a-zA-Z0-9' | head -c 20)
  RAND_JWT_SECRET=$(openssl rand -base64 48 | tr -dc 'a-zA-Z0-9' | head -c 48)
  RAND_ADMIN_PASS=$(openssl rand -base64 16 | tr -dc 'a-zA-Z0-9' | head -c 14)

  sed -i "s|^DB_PASSWORD=.*|DB_PASSWORD=${RAND_DB_PASS}|" .env
  sed -i "s|^DB_ROOT_PASSWORD=.*|DB_ROOT_PASSWORD=${RAND_ROOT_PASS}|" .env
  sed -i "s|^JWT_SECRET=.*|JWT_SECRET=${RAND_JWT_SECRET}|" .env
  sed -i "s|^ADMIN_PASSWORD=.*|ADMIN_PASSWORD=${RAND_ADMIN_PASS}|" .env
  sed -i "s|^CORS_ALLOWED_ORIGINS=.*|CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174,http://localhost:3000,http://localhost:3001,http://${PUBLIC_IP},http://${PUBLIC_IP}:3000,http://${PUBLIC_IP}:3001|" .env
  sed -i "s|^PASSWORD_RESET_URL=.*|PASSWORD_RESET_URL=http://${PUBLIC_IP}/reset-password|" .env

  echo "[+] Generated fresh secure secrets in .env"
  echo "    Admin Email   : $(grep '^ADMIN_EMAIL=' .env | cut -d'=' -f2)"
  echo "    Admin Password: $RAND_ADMIN_PASS"
  echo "    (Please save this password or change it in .env)"
fi

# 7. Build and run containers
echo "[+] Starting Docker Compose build and deployment..."
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d

# 8. Wait for Backend Health Check
echo "[+] Waiting for backend service to become healthy (up to 90 seconds)..."
HEALTHY=false
for i in {1..30}; do
  if curl -fsS http://localhost:8080/api/health >/dev/null 2>&1; then
    HEALTHY=true
    break
  fi
  sleep 3
done

echo ""
echo "=========================================================="
if [ "$HEALTHY" = true ]; then
  echo " [SUCCESS] All DRC Krishna Gen Store services are LIVE!  "
else
  echo " [!] Services started, but backend health check timed out."
  echo "     Check logs with: docker compose logs backend"
fi
echo "=========================================================="
echo " Customer Store : http://${PUBLIC_IP} (or http://${PUBLIC_IP}:3000)"
echo " Owner Portal   : http://${PUBLIC_IP}:3001"
echo " Backend Health : http://${PUBLIC_IP}:8080/api/health"
echo ""
echo " Owner Login credentials are defined in: .env"
echo " View running containers with: docker compose ps"
echo " View logs with:               docker compose logs -f"
echo "=========================================================="

