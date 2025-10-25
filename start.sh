#!/bin/bash

# Emergency Traffic Control System Startup Script

echo "🚨 Starting Emergency Traffic Control System..."
echo "=========================================="

# Check if .env file exists
if [ ! -f .env ]; then
    echo "❌ Error: .env file not found!"
    echo "Please create a .env file with your Supabase credentials:"
    echo ""
    echo "NEXT_PUBLIC_SUPABASE_URL=your_supabase_url"
    echo "NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key"
    echo "SUPABASE_URL=your_supabase_url"
    echo "SUPABASE_SERVICE_ROLE_KEY=your_service_role_key"
    echo ""
    exit 1
fi

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Error: Docker is not running!"
    echo "Please start Docker Desktop and try again."
    exit 1
fi

echo "✅ Docker is running"
echo "✅ Environment file found"

# Build and start the services
echo ""
echo "🔨 Building and starting services..."
echo "This may take a few minutes on the first run..."

if [ "$1" = "dev" ]; then
    echo "🚀 Starting in DEVELOPMENT mode..."
    docker-compose -f docker-compose.dev.yml up --build
else
    echo "🚀 Starting in PRODUCTION mode..."
    docker-compose up --build
fi