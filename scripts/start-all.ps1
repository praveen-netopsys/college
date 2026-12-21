$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot

Write-Host "Starting EduVista CMS (Server + Client + Python OMR Engine)..." -ForegroundColor Cyan

# Start Backend API Server (Port 5000)
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$RootDir'; npm --prefix server run dev"

# Start Frontend Vite Dev Server (Port 5173)
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$RootDir'; npm --prefix client run dev"

# Start Python FastAPI OMR Engine (Port 8000)
$VenvPython = Join-Path $RootDir "omr-engine\.venv\Scripts\python.exe"
if (Test-Path $VenvPython) {
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$RootDir\omr-engine'; & '$VenvPython' -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"
} else {
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$RootDir\omr-engine'; python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"
}

Write-Host "Launched all 3 services in separate terminals:" -ForegroundColor Green
Write-Host "  - Frontend:   http://localhost:5173"
Write-Host "  - Backend:    http://localhost:5000"
Write-Host "  - OMR Engine: http://localhost:8000"
