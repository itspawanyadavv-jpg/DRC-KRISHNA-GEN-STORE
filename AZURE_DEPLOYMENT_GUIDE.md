# Azure VM Deployment Guide for DRC Krishna Gen Store

This guide walks you through deploying **DRC Krishna Gen Store** onto a low-cost, high-performance Microsoft Azure Linux Virtual Machine using Docker Compose.

---

## Architecture Overview

```
                      INTERNET
                         │
                 ┌───────┴───────┐
                 │ Azure VM NSG  │ (Ports: 22, 80, 3001, 8080)
                 └───────┬───────┘
                         │
        ┌────────────────┴────────────────┐
        │        Azure Ubuntu VM          │
        │         (Standard_B2s)          │
        │                                 │
        │  ┌───────────────────────────┐  │
        │  │ customer-web (Nginx:80)   │  │ ──► http://<azure-ip>/
        │  │   └─► Proxies /api to     │  │
        │  └─────────────┬─────────────┘  │
        │                │                │
        │  ┌─────────────▼─────────────┐  │
        │  │ owner-web (Nginx:3001)    │  │ ──► http://<azure-ip>:3001/
        │  │   └─► Proxies /api to     │  │
        │  └─────────────┬─────────────┘  │
        │                │                │
        │  ┌─────────────▼─────────────┐  │
        │  │  backend (Spring Boot)    │  │ ──► http://<azure-ip>:8080/api/health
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

- **Customer Store**: Served directly on standard HTTP port `80` (and `3000`).
- **Owner Admin Portal**: Served on port `3001`.
- **Backend API & Health**: Port `8080`.
- **MySQL Database**: Internal Docker network only (isolated & secure from public internet).

---

## Step 1: Create the Azure Virtual Machine

1. Log in to the [Azure Portal](https://portal.azure.com/).
2. In the top search bar, search for **Virtual machines** and select it.
3. Click **Create** > **Azure virtual machine**.
4. Fill in the **Basics** tab:
   - **Subscription**: Your active Azure subscription.
   - **Resource group**: Click *Create new* -> enter `rg-drc-store`.
   - **Virtual machine name**: `vm-drc-store`.
   - **Region**: Choose a region close to your target audience (e.g., `Central India`, `East US`, or `West Europe`).
   - **Availability options**: `No infrastructure redundancy required`.
   - **Security type**: `Standard`.
   - **Image**: **Ubuntu Server 24.04 LTS - x64 Gen2** (or Ubuntu 22.04 LTS).
   - **VM architecture**: `x64`.
   - **Size**: **Standard_B2s** (2 vCPUs, 4 GiB memory, ~$15–$25/month, or covered by free trial credits).
   - **Authentication type**:
     - **SSH public key** (Recommended): Select *Generate new key pair* and username `azureuser`. When prompted later, download the private key `.pem` file to your computer.
     - OR **Password**: Enter a secure password if you prefer not managing SSH keys.
   - **Public inbound ports**: Select **Allow selected ports** -> check **SSH (22)**, **HTTP (80)**, **HTTPS (443)**.
5. **Disks Tab**:
   - OS disk type: **Standard SSD** (30 GiB is plenty).
6. **Networking Tab**:
   - Keep default virtual network and subnet.
   - **Public IP**: Ensure "Create new" is selected.
   - **NIC network security group**: `Basic`.
7. Click **Review + create** -> **Create**.
8. Save the `.pem` key file (e.g., `vm-drc-store_key.pem`) to a known folder (e.g. `C:\Users\<YourUser>\.ssh\`).

---

## Step 2: Configure Free Azure DNS Name & Inbound Ports

### A. Assign Free Azure DNS Name
1. Once the VM deployment completes, click **Go to resource**.
2. In the **Overview** pane, locate **DNS name** on the right side and click **Not configured** (or click the **Public IP address** link).
3. Under **Configuration**:
   - In **DNS name label (optional)**, enter a globally unique name, for example: `drc-genstore`.
   - Click **Save**.
4. Your VM now has a free, permanent address:  
   `drc-genstore.<region>.cloudapp.azure.com`

### B. Add Firewall Rules in Network Security Group (NSG)
By default, ports 22, 80, and 443 are open. Let's add ports `3001` (Owner Portal) and `8080` (Backend Health):
1. In the VM blade, on the left menu under **Networking**, click **Network settings**.
2. Click **Add inbound port rule**:
   - **Destination port ranges**: `3001`
   - **Protocol**: `TCP`
   - **Action**: `Allow`
   - **Priority**: `1020`
   - **Name**: `Port_3001_OwnerWeb`
   - Click **Add**.
3. Click **Add inbound port rule** again:
   - **Destination port ranges**: `8080`
   - **Protocol**: `TCP`
   - **Action**: `Allow`
   - **Priority**: `1030`
   - **Name**: `Port_8080_Backend`
   - Click **Add**.

---

## Step 3: Connect to the Azure VM via SSH

Open **PowerShell** on your local Windows PC:

```powershell
# If using SSH Key:
ssh -i "C:\path\to\vm-drc-store_key.pem" azureuser@<YOUR-VM-PUBLIC-IP-OR-DNS>

# Or if using Password:
ssh azureuser@<YOUR-VM-PUBLIC-IP-OR-DNS>
```

*(Note: On Windows, if SSH complains about file permissions on the `.pem` key, move it to `C:\Users\<username>\.ssh\` or run `icacls "path\to\key.pem" /inheritance:r /grant:r "$($env:USERNAME):(R)"`)*.

---

## Step 4: Deploy DRC Krishna Gen Store

Once connected to the VM terminal, run these commands:

### Option A: 1-Command Automated Setup (Recommended)

```bash
# Clone the repository
git clone https://github.com/itspawanyadavv-jpg/DRC-KRISHNA-GEN-STORE.git
cd DRC-KRISHNA-GEN-STORE/DRC

# Make the deploy script executable and run it
chmod +x deploy-azure-vm.sh
sudo ./deploy-azure-vm.sh
```

The script will automatically:
1. Configure a 4GB swap space to ensure smooth Docker and Maven builds.
2. Install Docker CE and the Docker Compose plugin.
3. Configure the Linux UFW firewall.
4. Auto-generate strong passwords for `DB_PASSWORD`, `DB_ROOT_PASSWORD`, `JWT_SECRET`, and `ADMIN_PASSWORD` in `.env`.
5. Set `CORS_ALLOWED_ORIGINS` to include the VM's public IP and Azure DNS.
6. Build and start all 4 containers (`db`, `backend`, `customer-web`, `owner-web`).
7. Verify backend health check at `http://localhost:8080/api/health`.

---

## Step 5: Verify Deployment

Once the deployment script finishes, open your browser and navigate to:

| Service | URL | Note |
|---|---|---|
| **Customer Web Store** | `http://<your-azure-dns>/` | Standard HTTP port 80 (or `:3000`) |
| **Owner Admin Portal** | `http://<your-azure-dns>:3001/` | Use admin credentials from `.env` |
| **Backend Health Check** | `http://<your-azure-dns>:8080/api/health` | Should return `{"status":"UP"}` |

### Retrieve or Customize Your Admin Password
To see the generated admin password:
```bash
grep -E 'ADMIN_EMAIL|ADMIN_PASSWORD' .env
```
You can edit `.env` at any time with `nano .env` and restart containers.

---

## Step 6: Ongoing Operations & Maintenance

### View Container Status
```bash
docker compose ps
```

### View Live Logs
```bash
# All logs:
docker compose logs -f

# Backend logs only:
docker compose logs -f backend

# Nginx customer logs:
docker compose logs -f customer-web
```

### Restart Services
```bash
docker compose restart
```

### Stop Services
```bash
docker compose down
```
*(Do **not** use `-v` flag with `down`, as `-v` deletes the persistent database and image uploads volumes).*

### Pull Updates from Git & Rebuild
```bash
git pull
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
```

### Backing Up Data
Your database and media are stored in persistent Docker volumes:
- `db_data`: MySQL database
- `uploads_data`: Product and category image uploads

To create a fast backup of the database:
```bash
docker compose exec db mysqldump -u root -p$(grep DB_ROOT_PASSWORD .env | cut -d= -f2) genstore > backup-$(date +%F).sql
```

---

## Step 7: Connecting a Custom Domain (Optional)

When you are ready to use a custom domain (e.g., `store.yourdomain.com` and `admin.yourdomain.com`):
1. In your domain registrar (GoDaddy, Namecheap, Cloudflare, etc.), create `A` records pointing to your VM's Public IP:
   - `store.yourdomain.com` -> `<VM_PUBLIC_IP>`
   - `admin.yourdomain.com` -> `<VM_PUBLIC_IP>`
2. Update `CORS_ALLOWED_ORIGINS` in `.env`:
   ```env
   CORS_ALLOWED_ORIGINS=https://store.yourdomain.com,https://admin.yourdomain.com
   ```
3. Use the included `Caddyfile` or Certbot on the VM for automatic HTTPS certificates.

