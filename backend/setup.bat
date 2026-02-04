@echo off
REM Green Corridor Backend Setup Script for Windows
REM This script installs all required Python dependencies

echo.
echo ================================================
echo   Green Corridor - Backend Setup
echo ================================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed or not in PATH
    echo Please install Python 3.8+ from https://www.python.org/
    pause
    exit /b 1
)

echo [INFO] Python found:
python --version
echo.

REM Navigate to backend directory
cd /d "%~dp0"

REM Check if requirements.txt exists
if not exist "requirements.txt" (
    echo [ERROR] requirements.txt not found!
    pause
    exit /b 1
)

echo [INFO] Installing dependencies from requirements.txt...
echo.

REM Upgrade pip
echo [STEP 1/2] Upgrading pip...
python -m pip install --upgrade pip

echo.
echo [STEP 2/2] Installing packages...
python -m pip install -r requirements.txt

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Failed to install dependencies
    pause
    exit /b 1
)

echo.
echo ================================================
echo   Installation Complete!
echo ================================================
echo.
echo Installed packages:
echo   - fastapi (Web framework)
echo   - uvicorn (ASGI server)
echo   - supabase (Database client)
echo   - fastapi-mqtt (MQTT integration)
echo   - pydantic (Data validation)
echo.

REM Check if .env file exists
if not exist ".env" (
    echo [WARNING] .env file not found!
    echo.
    echo Please create .env file with your Supabase credentials:
    echo   1. Copy .env.template to .env
    echo   2. Fill in your SUPABASE_URL and SUPABASE_KEY
    echo.
    if exist ".env.template" (
        echo [INFO] Template found: .env.template
        echo Run: copy .env.template .env
    )
    echo.
)

echo Next steps:
echo   1. Configure .env file with Supabase credentials
echo   2. Run: python main.py
echo   3. Backend will start on http://localhost:3001
echo.
echo ================================================

pause
