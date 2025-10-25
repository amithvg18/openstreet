# Emergency Traffic Control System - Docker Setup

This guide will help you run the complete Emergency Traffic Control System using Docker Compose with a single command.

## 🚀 Quick Start

### Prerequisites
- Docker Desktop installed and running
- A `.env` file with your Supabase credentials

### 1. Setup Environment Variables

Create a `.env` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

### 2. Run the System

#### Windows:
```bash
./start.bat
```

#### Linux/macOS:
```bash
chmod +x start.sh
./start.sh
```

#### Manual Docker Compose:
```bash
docker-compose up --build
```

## 🔧 Available Commands

### Production Mode (Default)
```bash
docker-compose up --build
```
- Optimized build
- Frontend runs on http://localhost:3000
- Simulation starts automatically after frontend is ready

### Development Mode
```bash
docker-compose -f docker-compose.dev.yml up --build
```
- Hot reload enabled
- Volume mounting for live code changes
- Better for development

### Stop the System
```bash
docker-compose down
```

### View Logs
```bash
# All services
docker-compose logs -f

# Frontend only
docker-compose logs -f frontend

# Simulation only
docker-compose logs -f simulation
```

## 📦 System Architecture

The Docker setup includes:

1. **Frontend Service** (`frontend`)
   - Next.js application
   - Runs on port 3000
   - Handles the web dashboard and API endpoints

2. **Simulation Service** (`simulation`)
   - Ambulance simulation script
   - Automatically starts after frontend is healthy
   - Simulates ambulance movements and proximity alerts

## 🌐 Access Points

- **Web Dashboard**: http://localhost:3000
- **API Endpoints**: http://localhost:3000/api/*

## 🔍 System Features

When running, the system provides:

- 🗺️ **Real-time Map View**: Live ambulance tracking
- 🚦 **Traffic Light Controls**: Visual traffic light status with ESP32 IDs
- 🚨 **Emergency Alerts**: 1km proximity detection and alerts
- 📊 **Live Dashboard**: Real-time statistics and monitoring

## 🚨 Traffic Light Lifecycle

1. **Journey Start**: All traffic lights set to RED/NORMAL
2. **1km Proximity**: Traffic lights change to GREEN (Emergency mode)
3. **Pass Through**: Traffic lights return to NORMAL behavior

## 🛠️ Troubleshooting

### Common Issues

1. **Port 3000 already in use**:
   ```bash
   # Find and kill the process using port 3000
   netstat -ano | findstr :3000
   taskkill /PID <process_id> /F
   ```

2. **Docker not running**:
   - Start Docker Desktop
   - Wait for it to fully initialize

3. **Environment variables not loaded**:
   - Ensure `.env` file exists in project root
   - Check file contains all required variables

4. **Simulation not starting**:
   - Check frontend health: http://localhost:3000/api/ambulances
   - View simulation logs: `docker-compose logs simulation`

### Health Checks

The system includes health checks to ensure proper startup order:
- Frontend must be responding before simulation starts
- 30-second intervals with 3 retries

## 📝 Development

### Making Changes

1. **Frontend changes** (Development mode):
   - Files are volume-mounted
   - Changes reflect immediately with hot reload

2. **Backend/API changes**:
   - Restart the container: `docker-compose restart frontend`

3. **Simulation changes**:
   - Restart the container: `docker-compose restart simulation`

### Viewing Database

The system connects to your Supabase database:
- Traffic lights: `traffic_lights` table
- Ambulances: `ambulances` table

## 🚀 Production Deployment

For production deployment:

1. Update environment variables for production
2. Use the production Docker Compose file
3. Consider using Docker Swarm or Kubernetes for scaling

## 📚 Additional Resources

- [Supabase Setup Guide](./SUPABASE_SETUP.md)
- [Database Setup Guide](./DATABASE_SETUP.md)
- [Quick Start Guide](./QUICK_START.md)