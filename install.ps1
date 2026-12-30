# Leading1 Single-Command Installer (Windows PowerShell)
# Usage: irm https://raw.githubusercontent.com/SandeshYaar/Leading1/main/install.ps1 | iex

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "=============================================" -ForegroundColor Blue
Write-Host "  Leading1 Installer — Free Google Maps Scraper" -ForegroundColor Cyan
Write-Host "  By SandeshYaar | MIT Open-Source License" -ForegroundColor Gray
Write-Host "=============================================" -ForegroundColor Blue
Write-Host ""

# Check prerequisites
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] Git is not installed. Please install Git from https://git-scm.com/download/win" -ForegroundColor Red
    exit 1
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] Node.js 18+ is not installed. Please install Node.js from https://nodejs.org" -ForegroundColor Red
    exit 1
}

$targetDir = Join-Path (Get-Location) "Leading1"

if (-not (Test-Path $targetDir)) {
    Write-Host "[1/3] Cloning Leading1 repository..." -ForegroundColor Yellow
    git clone https://github.com/SandeshYaar/Leading1.git $targetDir
} else {
    Write-Host "[1/3] Existing Leading1 folder found. Updating..." -ForegroundColor Yellow
    git -C $targetDir pull origin main
}

Set-Location $targetDir

Write-Host "[2/3] Installing dependencies, Playwright Chromium, and local AI (Ollama)..." -ForegroundColor Yellow
npm run setup

Write-Host ""
Write-Host "[3/3] Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "To launch Leading1:" -ForegroundColor Cyan
Write-Host "  cd Leading1"
Write-Host "  npm start            # Web app (http://localhost:4000)"
Write-Host "  npm run electron:dev # Desktop app"
Write-Host ""
