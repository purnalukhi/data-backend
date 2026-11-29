# DataInsight AI - Quick Start Script
# Run this script from the "Purna ide" root directory

$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   DataInsight AI - Quick Start" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

# --- Backend ---
Write-Host "`n[1/2] Starting Backend (FastAPI)..." -ForegroundColor Yellow
$backendDir = Join-Path $PSScriptRoot "backend"
if (-not (Test-Path $backendDir)) {
    Write-Host "ERROR: 'backend' folder not found." -ForegroundColor Red
    exit 1
}

Start-Process -WindowStyle Minimized powershell -ArgumentList "-NoExit", "-Command",
    "Set-Location '$backendDir'; python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

Write-Host "   Backend starting at http://127.0.0.1:8000" -ForegroundColor Green
Write-Host "   API Docs:   http://127.0.0.1:8000/docs" -ForegroundColor Green
Write-Host "   Health:     http://127.0.0.1:8000/api/health" -ForegroundColor Green

# Wait for backend
Write-Host "   Waiting for backend..." -ForegroundColor Gray
Start-Sleep -Seconds 4

# --- Frontend ---
Write-Host "`n[2/2] Starting Frontend (Vite)..." -ForegroundColor Yellow
$frontendDir = Join-Path $PSScriptRoot "frontend"
if (-not (Test-Path $frontendDir)) {
    Write-Host "ERROR: 'frontend' folder not found." -ForegroundColor Red
    exit 1
}

Start-Process -WindowStyle Minimized powershell -ArgumentList "-NoExit", "-Command",
    "Set-Location '$frontendDir'; node_modules\.bin\vite.cmd --host 127.0.0.1 --port 5173"

Write-Host "   Frontend starting at http://localhost:5173" -ForegroundColor Green

Start-Sleep -Seconds 3

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "   App ready! Opening browser..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Start-Process "http://localhost:5173"
