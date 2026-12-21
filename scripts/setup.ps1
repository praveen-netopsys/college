$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot
Set-Location $RootDir

Write-Host "=== EduVista College Management System Setup ===" -ForegroundColor Cyan

# 1. Copy .env.example files if .env is missing
if (-not (Test-Path "server\.env") -and (Test-Path "server\.env.example")) {
    Copy-Item "server\.env.example" "server\.env"
    Write-Host "[+] Created server\.env from server\.env.example (update DATABASE_URL before db:push)" -ForegroundColor Yellow
}

if (-not (Test-Path "client\.env") -and (Test-Path "client\.env.example")) {
    Copy-Item "client\.env.example" "client\.env"
    Write-Host "[+] Created client\.env from client\.env.example" -ForegroundColor Yellow
}

# 2. Install Node.js dependencies
Write-Host "[1/4] Installing server dependencies..." -ForegroundColor Green
npm --prefix server install

Write-Host "[2/4] Installing client dependencies..." -ForegroundColor Green
npm --prefix client install

# 3. Generate Prisma Client
Write-Host "[3/4] Generating Prisma Client..." -ForegroundColor Green
npm --prefix server run db:generate

# 4. Setup Python OMR Engine virtual environment
Write-Host "[4/4] Setting up Python OMR Engine..." -ForegroundColor Green
if (-not (Test-Path "omr-engine\.venv")) {
    python -m venv omr-engine\.venv
}
& "omr-engine\.venv\Scripts\python.exe" -m pip install --upgrade pip
& "omr-engine\.venv\Scripts\pip.exe" install -r omr-engine\requirements.txt

Write-Host "`nSetup complete!" -ForegroundColor Cyan
Write-Host "Next steps:"
Write-Host "  1. Verify server\.env DATABASE_URL"
Write-Host "  2. Run: npm run db:push && npm run db:seed"
Write-Host "  3. Run: .\scripts\start-all.ps1"
