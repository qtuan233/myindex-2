@echo off
title QTTQ - Production Server
cd /d "%~dp0"

echo ============================================
echo   QTTQ - Production Mode (LAN Sharing)
echo   Local storage - No network dependency
echo ============================================
echo.

:: Check pnpm
where pnpm >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] pnpm not found. Install: npm install -g pnpm
    pause
    exit /b 1
)

:: Kill old process on port 3000
echo [0/2] Killing old process on port 3000...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000" ^| findstr "LISTENING"') do (
    echo        Killing PID %%a...
    taskkill /PID %%a /F >nul 2>&1
)
timeout /t 2 /nobreak >nul

:: Clean old build
if exist ".next" (
    echo        Cleaning old build cache...
    rmdir /s /q ".next" >nul 2>&1
)

:: Build
echo.
echo [1/2] Building...
call pnpm build
if %errorlevel% neq 0 (
    echo [ERROR] Build failed
    pause
    exit /b 1
)

:: Start server (bind to all interfaces for LAN access)
echo.
echo [2/2] Starting production server on 0.0.0.0:3000...
echo.
echo ============================================
echo   Local:    http://localhost:3000
echo   LAN:      http://YOUR-IP:3000
echo   Test:     http://YOUR-IP:3000/test.html
echo   Stop:     Press Ctrl+C
echo ============================================
echo.

call pnpm start

pause
