@echo off
REM Green Corridor System - Quick Launcher
REM This script starts the entire system with one command

title Green Corridor System

echo.
echo ================================================
echo   🚨 GREEN CORRIDOR SYSTEM - LAUNCHER 🚨
echo ================================================
echo.

REM Check if backend is set up
if not exist "backend\.env" (
    echo [WARNING] Backend .env file not found!
    echo Please configure backend/.env before starting.
    echo.
    echo Run: cd backend ^&^& copy .env.template .env
    echo Then edit .env with your Supabase credentials.
    echo.
    pause
    exit /b 1
)

echo [✓] Environment file found
echo.

REM Start Backend
echo [STEP 1/2] Starting FastAPI Backend...
echo.
start "Green Corridor Backend" cmd /k "cd /d %~dp0backend && echo Starting backend server... && python main.py"
timeout /t 3 /nobreak >nul

echo [✓] Backend started on http://localhost:3001
echo.

REM Start Frontend
echo [STEP 2/2] Starting Next.js Frontend...
echo.
start "Green Corridor Frontend" cmd /k "cd /d %~dp0 && echo Starting frontend server... && npm run dev"
timeout /t 3 /nobreak >nul

echo [✓] Frontend started on http://localhost:3000
echo.

echo ================================================
echo   🎉 GREEN CORRIDOR SYSTEM IS RUNNING!
echo ================================================
echo.
echo Backend:  http://localhost:3001
echo Frontend: http://localhost:3000
echo Docs:     http://localhost:3001/docs
echo.
echo ================================================
echo   📋 NEXT STEPS
echo ================================================
echo.
echo 1. Open http://localhost:3000/login
echo 2. Click "Register" tab
echo 3. Fill in vehicle details
echo 4. Upload code to ESP32
echo 5. Test the system!
echo.
echo ================================================
echo   📚 DOCUMENTATION
echo ================================================
echo.
echo - Quick Start: QUICK_START_GREEN_CORRIDOR.md
echo - Full Guide:  GREEN_CORRIDOR_SETUP.md
echo - API Docs:    http://localhost:3001/docs
echo.
echo ================================================
echo.
echo Press any key to view system logs...
pause >nul

REM Keep window open
echo.
echo System is running in separate windows.
echo Close those windows to stop the services.
echo.
pause
