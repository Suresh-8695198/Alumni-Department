# Deployment Preparation Script for Alumni Department Portal
# Run this script on Windows before uploading to OCI

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Alumni Department Portal - Deployment Prep" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# Get script directory
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $ScriptDir

Write-Host "Project Root: $ProjectRoot" -ForegroundColor Yellow
Write-Host ""

# Step 1: Check backend environment configuration
Write-Host "Step 1: Checking backend environment configuration..." -ForegroundColor Yellow
$BackendEnv = Join-Path $ProjectRoot "department_backend\.env"
$BackendEnvProd = Join-Path $ProjectRoot "department_backend\.env.production"

if (-not (Test-Path $BackendEnv)) {
    if (Test-Path $BackendEnvProd) {
        Write-Host "Copying .env.production to .env" -ForegroundColor Green
        Copy-Item $BackendEnvProd $BackendEnv
    } else {
        Write-Host "ERROR: .env.production not found in department_backend/" -ForegroundColor Red
        Write-Host "Please create .env.production with your production settings" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host ".env file already exists" -ForegroundColor Green
}
Write-Host ""

# Step 2: Check frontend environment configuration
Write-Host "Step 2: Checking frontend environment configuration..." -ForegroundColor Yellow
$FrontendEnvProd = Join-Path $ProjectRoot "department_frontend\.env.production"

if (Test-Path $FrontendEnvProd) {
    Write-Host ".env.production found in frontend" -ForegroundColor Green
} else {
    Write-Host "ERROR: .env.production not found in department_frontend/" -ForegroundColor Red
    Write-Host "Please create .env.production with your production API URL" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Step 3: Check if Python is installed
Write-Host "Step 3: Checking Python installation..." -ForegroundColor Yellow
try {
    $pythonVersion = python --version 2>&1
    Write-Host "Python found: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "ERROR: Python not found. Please install Python 3.8 or higher" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Step 4: Check if Node.js is installed
Write-Host "Step 4: Checking Node.js installation..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version 2>&1
    Write-Host "Node.js found: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "ERROR: Node.js not found. Please install Node.js 18 or higher" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Step 5: Install frontend dependencies
Write-Host "Step 5: Installing frontend dependencies..." -ForegroundColor Yellow
Set-Location (Join-Path $ProjectRoot "department_frontend")

if (-not (Test-Path "node_modules")) {
    Write-Host "Installing npm packages..." -ForegroundColor Cyan
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "ERROR: Failed to install npm packages" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "node_modules already exists, skipping npm install" -ForegroundColor Green
}
Write-Host ""

# Step 6: Build frontend for production
Write-Host "Step 6: Building frontend for production..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Frontend build failed" -ForegroundColor Red
    exit 1
} else {
    Write-Host "Frontend built successfully" -ForegroundColor Green
}
Write-Host ""

# Step 7: Create deployment package info
Write-Host "Step 7: Creating deployment information..." -ForegroundColor Yellow
$DeployInfo = @"
Alumni Department Portal - Deployment Package
Generated: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")

Files to upload to OCI:
1. department_backend/ (entire folder)
2. department_frontend/dist/ (built frontend)
3. scripts/ (deployment scripts)

Next Steps:
1. Upload these files to your OCI instance at /var/www/alumni-department/
2. Follow the deployment guide in .agent/workflows/deploy-to-oci.md
3. Configure Nginx and Gunicorn on the server
4. Update firewall rules to allow ports 8001 and 3001

Important:
- Make sure .env file in department_backend has correct production values
- Update ALLOWED_HOSTS and CORS settings in Django settings
- Test the deployment after setup

For detailed instructions, see: .agent/workflows/deploy-to-oci.md
"@

$DeployInfoPath = Join-Path $ProjectRoot "DEPLOYMENT_INFO.txt"
$DeployInfo | Out-File -FilePath $DeployInfoPath -Encoding UTF8
Write-Host "Deployment info saved to: DEPLOYMENT_INFO.txt" -ForegroundColor Green
Write-Host ""

# Step 8: Create necessary directories
Write-Host "Step 8: Creating necessary directories..." -ForegroundColor Yellow
$BackendPath = Join-Path $ProjectRoot "department_backend"
New-Item -ItemType Directory -Force -Path (Join-Path $BackendPath "logs") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $BackendPath "media") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $BackendPath "static") | Out-Null
Write-Host "Directories created" -ForegroundColor Green
Write-Host ""

# Summary
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Deployment preparation completed!" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Files ready for deployment:" -ForegroundColor Yellow
Write-Host "  - Backend: $ProjectRoot\department_backend" -ForegroundColor White
Write-Host "  - Frontend: $ProjectRoot\department_frontend\dist" -ForegroundColor White
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Upload files to OCI instance using SCP or FileZilla" -ForegroundColor White
Write-Host "  2. Follow deployment guide: .agent\workflows\deploy-to-oci.md" -ForegroundColor White
Write-Host "  3. Configure server (Nginx, Gunicorn, MySQL)" -ForegroundColor White
Write-Host "  4. Test the deployment" -ForegroundColor White
Write-Host ""
Write-Host "Press any key to continue..." -ForegroundColor Cyan
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
