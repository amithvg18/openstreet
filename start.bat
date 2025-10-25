@echo off
REM Emergency Traffic Control System Startup Script for Windows

echo 🚨 Starting Emergency Traffic Control System...
echo ==========================================

REM Check if .env file exists
if not exist .env (
    echo ❌ Error: .env file not found!
    echo Please create a .env file with your Supabase credentials:
    echo.
    echo NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
    echo NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
    echo SUPABASE_URL=your_supabase_url
    echo SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
    echo.
    pause
    exit /b 1
)

REM Check if Docker is running
docker info >nul 2>&1
if errorlevel 1 (
    echo ❌ Error: Docker is not running!
    echo Please start Docker Desktop and try again.
    pause
    exit /b 1
)

echo ✅ Docker is running
echo ✅ Environment file found

echo.
echo 🔨 Building and starting services...
echo This may take a few minutes on the first run...

if "%1"=="dev" (
    echo 🚀 Starting in DEVELOPMENT mode...
    docker-compose -f docker-compose.dev.yml up --build
) else (
    echo 🚀 Starting in PRODUCTION mode...
    docker-compose up --build
)