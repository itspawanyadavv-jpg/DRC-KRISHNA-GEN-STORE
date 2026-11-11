# ==============================================================================
# DRC Krishna Gen Store - Automated AWS EC2 Provisioning Script
# Requirements: AWS CLI installed and configured (run 'aws configure' if needed)
# Region: ap-south-1 (Mumbai, India)
# ==============================================================================

param(
    [string]$Region = "ap-south-1",
    [string]$InstanceType = "t3.small", # Free-Tier eligible on this account (2GB RAM + 4GB swap)
    [string]$KeyName = "drc-ec2-key",
    [string]$SecurityGroupName = "drc-store-sg"
)

$ErrorActionPreference = "Stop"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " Provisioning AWS EC2 instance for DRC Krishna Gen Store " -ForegroundColor Cyan
Write-Host " Region: $Region | Type: $InstanceType" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Check AWS CLI Identity
try {
    $identity = aws sts get-caller-identity --output json | ConvertFrom-Json
    Write-Host "[+] Authenticated as IAM ARN: $($identity.Arn)" -ForegroundColor Green
} catch {
    Write-Host "[-] AWS CLI is not logged in. Please run 'aws configure' first." -ForegroundColor Red
    exit 1
}

# 2. Get Default VPC
Write-Host "[+] Querying default VPC in $Region..." -ForegroundColor Yellow
$vpcId = (aws ec2 describe-vpcs --region $Region --filters "Name=isDefault,Values=true" --query "Vpcs[0].VpcId" --output text)
if (-not $vpcId -or $vpcId -eq "None") {
    Write-Host "[-] No default VPC found in $Region. Specify an existing VPC." -ForegroundColor Red
    exit 1
}
Write-Host "[+] Using VPC: $vpcId" -ForegroundColor Green

# 3. Create or find Security Group
Write-Host "[+] Setting up Security Group '$SecurityGroupName'..." -ForegroundColor Yellow
$sgId = (aws ec2 describe-security-groups --region $Region --filters "Name=group-name,Values=$SecurityGroupName" "Name=vpc-id,Values=$vpcId" --query "SecurityGroups[0].GroupId" --output text)
if (-not $sgId -or $sgId -eq "None") {
    $sgId = (aws ec2 create-security-group --region $Region --group-name $SecurityGroupName --description "Security group for DRC Krishna Gen Store" --vpc-id $vpcId --query "GroupId" --output text)
    Write-Host "[+] Created Security Group: $sgId" -ForegroundColor Green

    # Add Inbound rules: 22 (SSH), 80 (HTTP), 443 (HTTPS), 3001 (Owner Web), 8080 (API Health)
    Write-Host "[+] Configuring inbound firewall rules..." -ForegroundColor Yellow
    aws ec2 authorize-security-group-ingress --region $Region --group-id $sgId --protocol tcp --port 22 --cidr 0.0.0.0/0 | Out-Null
    aws ec2 authorize-security-group-ingress --region $Region --group-id $sgId --protocol tcp --port 80 --cidr 0.0.0.0/0 | Out-Null
    aws ec2 authorize-security-group-ingress --region $Region --group-id $sgId --protocol tcp --port 443 --cidr 0.0.0.0/0 | Out-Null
    aws ec2 authorize-security-group-ingress --region $Region --group-id $sgId --protocol tcp --port 3001 --cidr 0.0.0.0/0 | Out-Null
    aws ec2 authorize-security-group-ingress --region $Region --group-id $sgId --protocol tcp --port 8080 --cidr 0.0.0.0/0 | Out-Null
} else {
    Write-Host "[*] Security Group already exists: $sgId" -ForegroundColor Gray
}

# 4. Create or reuse Key Pair
$pemPath = Join-Path $HOME ".ssh\$KeyName.pem"
$existingKey = (aws ec2 describe-key-pairs --region $Region --filters "Name=key-name,Values=$KeyName" --query "KeyPairs[0].KeyName" --output text)

if (-not $existingKey -or $existingKey -eq "None") {
    Write-Host "[+] Generating new EC2 SSH Key Pair '$KeyName'..." -ForegroundColor Yellow
    if (-not (Test-Path (Join-Path $HOME ".ssh"))) { New-Item -ItemType Directory -Path (Join-Path $HOME ".ssh") | Out-Null }
    $keyMaterial = (aws ec2 create-key-pair --region $Region --key-name $KeyName --query "KeyMaterial" --output text)
    [System.IO.File]::WriteAllText($pemPath, $keyMaterial)
    icacls $pemPath /inheritance:r /grant:r "$($env:USERNAME):(R)" | Out-Null
    Write-Host "[+] SSH private key saved securely to: $pemPath" -ForegroundColor Green
} else {
    Write-Host "[*] Key Pair '$KeyName' already registered on AWS." -ForegroundColor Gray
}

# 5. Get Ubuntu 24.04 LTS AMI ID
Write-Host "[+] Looking up Ubuntu 24.04 LTS AMI in $Region..." -ForegroundColor Yellow
$amiId = (aws ssm get-parameter --name "/aws/service/canonical/ubuntu/server/24.04/stable/current/amd64/hvm/ebs-gp3/ami-id" --region $Region --query "Parameter.Value" --output text)
Write-Host "[+] AMI: $amiId" -ForegroundColor Green

# 6. Launch the EC2 Instance
Write-Host "[+] Launching $InstanceType instance..." -ForegroundColor Yellow
$instanceId = (aws ec2 run-instances `
    --region $Region `
    --image-id $amiId `
    --instance-type $InstanceType `
    --key-name $KeyName `
    --security-group-ids $sgId `
    --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=drc-krishna-store}]" `
    --query "Instances[0].InstanceId" `
    --output text)

if (-not $instanceId -or $instanceId -eq "None") {
    Write-Host "[-] Failed to launch instance. Check error above." -ForegroundColor Red
    exit 1
}

Write-Host "[+] Instance launched! Instance ID: $instanceId" -ForegroundColor Green
Write-Host "[+] Waiting for instance to obtain public IP..." -ForegroundColor Yellow

$publicIp = ""
for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep 3
    $publicIp = (aws ec2 describe-instances --region $Region --instance-ids $instanceId --query "Reservations[0].Instances[0].PublicIpAddress" --output text)
    if ($publicIp -and $publicIp -ne "None") { break }
}

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Green
Write-Host " AWS EC2 Instance is Ready!" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host " Instance ID : $instanceId"
Write-Host " Public IP   : $publicIp"
Write-Host " Region      : $Region"
Write-Host " SSH Key     : $pemPath"
Write-Host ""
Write-Host " Connect to your server with:" -ForegroundColor Cyan
Write-Host " ssh -i `"$pemPath`" ubuntu@$publicIp" -ForegroundColor Yellow
Write-Host ""
Write-Host " Once connected, deploy with 1 command:" -ForegroundColor Cyan
Write-Host " git clone https://github.com/itspawanyadavv-jpg/DRC-KRISHNA-GEN-STORE.git && cd DRC-KRISHNA-GEN-STORE/DRC && chmod +x deploy-aws-ec2.sh && sudo ./deploy-aws-ec2.sh" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Green

