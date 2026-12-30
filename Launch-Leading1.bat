@echo off
title Leading1 Desktop Launcher
cd /d "%~dp0"

echo ===================================================
echo   Leading1 - Google Maps Lead Scraper & CRM
echo ===================================================
echo Starting Leading1 Desktop Application...
echo.

:: Ensure build directory exists
if not exist "dist\index.html" (
    echo Building frontend production assets...
    call npm run build
)

:: Launch Leading1 in Electron with background scraper server
echo Launching desktop window...
start "" npx electron .

exit /b 0
