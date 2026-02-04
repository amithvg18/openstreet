# 🚨 Green Corridor Emergency Traffic Control System

A comprehensive IoT solution that enables emergency vehicles (ambulances, fire trucks) to automatically control traffic lights via MQTT, creating a clear path ("Green Corridor") during emergencies.

## 🎯 System Overview

This system integrates:
- **Next.js Frontend** - Registration and vehicle management
- **FastAPI Backend** - MQTT broker integration with proximity detection
- **Supabase Database** - User authentication and vehicle profiles
- **ESP32 Hardware** - Physical traffic light controller via MQTT
- **HiveMQ Broker** - Real-time communication protocol

### How It Works

```mermaid
sequenceDiagram
    participant Vehicle as Emergency Vehicle
    participant Backend as FastAPI Backend
    participant MQTT as MQTT Broker
    participant ESP32 as ESP32 Controller
    
    Vehicle->>Backend: Register (email, vehicle_id, type)
    Backend->>Supabase: Store profile
    
    Vehicle->>Backend: Update Location (lat, lon)
    Backend->>Backend: Calculate Distance
    
    alt Distance < 1km AND (ambulance OR firetruck)
        Backend->>MQTT: Publish "LANE_1_GREEN"
        MQTT->>ESP32: Receive Command
        ESP32->>ESP32: Green LED ON, Red LED OFF
        Backend->>Vehicle: "GREEN_CORRIDOR_ACTIVE"
    else
        Backend->>MQTT: Publish "NORMAL_FLOW"
        MQTT->>ESP32: Receive Command
        ESP32->>ESP32: Red LED ON, Green LED OFF
        Backend->>Vehicle: "NORMAL_FLOW"
    end
```

## 📦 Project Structure

```
e:\project\
├── 📱 Frontend (Next.js)
│   ├── app/
│   │   ├── login/
│   │   │   └── page.tsx          # Registration & Login with vehicle details
│   │   └── api/                  # API routes
│   └── components/               # UI components
│
├── 🔧 Backend (FastAPI)
│   ├── main.py                   # MQTT + Proximity logic
│   ├── requirements.txt          # Python dependencies
│   ├── .env.template             # Environment variables template
│   ├── setup.bat                 # Windows setup script
│   └── test_green_corridor.py   # Test suite
│
├── 💾 Database (Supabase)
│   └── init.sql                  # Database schema (profiles table)
│
├── 🔴🟢 Hardware (ESP32)
│   └── green_corridor.ino        # Arduino C++ code
│
└── 📚 Documentation
    ├── GREEN_CORRIDOR_SETUP.md   # Detailed implementation guide
    ├── QUICK_START_GREEN_CORRIDOR.md  # 10-minute quick start
    └── README_GREEN_CORRIDOR.md  # This file
```

## 🚀 Quick Start

### Prerequisites

- Python 3.8+
- Node.js 16+
- Supabase account
- ESP32 board + Arduino IDE
- WiFi network

### 1. Database Setup

```sql
-- Run in Supabase SQL Editor
CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    vehicle_id TEXT UNIQUE,
    vehicle_type TEXT CHECK (vehicle_type IN ('ambulance', 'firetruck', 'navigation_details')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### 2. Backend Setup

```bash
cd backend

# Windows
setup.bat

# Or manually:
pip install -r requirements.txt

# Configure environment
copy .env.template .env
# Edit .env with your Supabase credentials

# Start backend
python main.py
```

### 3. Frontend Setup

```bash
npm install
npm run dev
```

### 4. ESP32 Setup

1. Open `esp32/green_corridor.ino` in Arduino IDE
2. Update WiFi credentials
3. Upload to ESP32
4. Open Serial Monitor (115200 baud)

## 📋 Features Implemented

### ✅ Module 1: Authentication & Database

- [x] Profiles table in Supabase with vehicle details
- [x] FastAPI `/register` endpoint
- [x] Frontend registration form with:
  - Email input
  - Password input
  - Vehicle ID input
  - Vehicle Type dropdown (ambulance, firetruck, navigation_details)

### ✅ Module 2: MQTT Integration & Proximity Logic

- [x] `fastapi-mqtt` integration with HiveMQ broker
- [x] Haversine distance calculation
- [x] `/update-location` endpoint
- [x] Proximity threshold: 1.0 km
- [x] Automatic MQTT publishing:
  - `LANE_1_GREEN` - Green Corridor activation
  - `NORMAL_FLOW` - Normal traffic flow

### ✅ Module 3: ESP32 Hardware

- [x] MQTT subscriber using PubSubClient
- [x] WiFi connectivity
- [x] LED control logic:
  - GPIO 12: Green LED
  - GPIO 13: Red LED
- [x] Serial debugging output

## 🧪 Testing

### Manual Testing

```bash
# Run comprehensive test suite
cd backend
python test_green_corridor.py
```

### cURL Testing

```bash
# Register vehicle
curl -X POST http://localhost:3001/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ambulance@test.com",
    "password": "test123",
    "vehicle_id": "KA-01-TEST-999",
    "vehicle_type": "ambulance"
  }'

# Trigger Green Corridor (close to traffic light)
curl -X POST http://localhost:3001/update-location \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "YOUR_USER_ID",
    "lat": 12.9716,
    "lon": 77.5946
  }'
```

### Expected Hardware Behavior

| Scenario | Distance | MQTT Message | Green LED | Red LED |
|----------|----------|--------------|-----------|---------|
| Green Corridor | < 1km | `LANE_1_GREEN` | ✅ ON | ❌ OFF |
| Normal Flow | > 1km | `NORMAL_FLOW` | ❌ OFF | ✅ ON |

## 📡 API Reference

### POST /register

Register an emergency vehicle.

**Request:**
```json
{
  "email": "ambulance@hospital.com",
  "password": "secure_password",
  "vehicle_id": "KA-01-EM-1234",
  "vehicle_type": "ambulance"
}
```

**Response:**
```json
{
  "success": true,
  "user_id": "uuid-generated",
  "email": "ambulance@hospital.com",
  "vehicle_type": "ambulance",
  "message": "Registration successful"
}
```

### POST /update-location

Update vehicle location and trigger corridor logic.

**Request:**
```json
{
  "user_id": "user-uuid",
  "lat": 12.9716,
  "lon": 77.5946
}
```

**Response (Green Corridor):**
```json
{
  "success": true,
  "status": "GREEN_CORRIDOR_ACTIVE",
  "distance_km": 0.85,
  "vehicle_type": "ambulance",
  "mqtt_message": "LANE_1_GREEN"
}
```

**Response (Normal Flow):**
```json
{
  "success": true,
  "status": "NORMAL_FLOW",
  "distance_km": 2.3,
  "vehicle_type": "ambulance",
  "mqtt_message": "NORMAL_FLOW"
}
```

## 🔧 Configuration

### Backend Configuration

Edit `backend/.env`:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key-here
MQTT_BROKER=broker.hivemq.com
MQTT_PORT=1883
MQTT_TOPIC=trafcon360/control
TRAFFIC_LIGHT_LAT=12.9716
TRAFFIC_LIGHT_LON=77.5946
PROXIMITY_THRESHOLD_KM=1.0
```

### ESP32 Configuration

Edit `esp32/green_corridor.ino`:

```cpp
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";
const char* client_id = "ESP32_TrafficLight_001";
```

## 🎓 Technical Details

### Distance Calculation (Haversine Formula)

```python
def calculate_haversine_distance(lat1, lon1, lat2, lon2):
    R = 6371  # Earth radius in kilometers
    
    lat1_rad = radians(lat1)
    lat2_rad = radians(lat2)
    delta_lat = radians(lat2 - lat1)
    delta_lon = radians(lon2 - lon1)
    
    a = sin(delta_lat/2)**2 + cos(lat1_rad) * cos(lat2_rad) * sin(delta_lon/2)**2
    c = 2 * atan2(sqrt(a), sqrt(1-a))
    
    return R * c
```

### MQTT Topics

| Topic | Direction | Payload | Description |
|-------|-----------|---------|-------------|
| `trafcon360/control` | Backend → ESP32 | `LANE_1_GREEN` | Activate Green Corridor |
| `trafcon360/control` | Backend → ESP32 | `NORMAL_FLOW` | Resume normal traffic |

### Vehicle Types

- `ambulance` - Triggers Green Corridor
- `firetruck` - Triggers Green Corridor
- `navigation_details` - Does NOT trigger Green Corridor

## 📊 System Requirements

### Backend
- Python 3.8+
- FastAPI 0.100.0+
- Supabase Python Client
- fastapi-mqtt 2.1.0+

### Frontend
- Node.js 16+
- Next.js 13+
- React 18+

### Hardware
- ESP32 Development Board
- 2x LEDs (Green, Red)
- 2x 220Ω Resistors
- Breadboard & Jumper Wires

## 🔐 Security Considerations

For production deployment:

- [ ] Use private MQTT broker with authentication
- [ ] Enable SSL/TLS for API endpoints
- [ ] Implement rate limiting
- [ ] Add API key authentication
- [ ] Encrypt sensitive data
- [ ] Use environment variables for all credentials
- [ ] Enable CORS only for trusted domains
- [ ] Implement proper session management

## 🐛 Troubleshooting

### Backend Issues

**Port already in use:**
```bash
# Windows
netstat -ano | findstr :3001
taskkill /PID <PID> /F
```

**Supabase connection failed:**
- Verify `.env` credentials
- Check Supabase project status
- Ensure internet connectivity

### ESP32 Issues

**WiFi not connecting:**
- Verify SSID and password
- Use 2.4GHz network (ESP32 doesn't support 5GHz)
- Check WiFi signal strength

**MQTT connection failed:**
- Verify internet connectivity
- Check HiveMQ broker status
- Review Serial Monitor logs

**LEDs not working:**
- Verify GPIO connections (12=Green, 13=Red)
- Check resistor values (220Ω)
- Test with simple blink sketch

## 📚 Documentation

- **Detailed Setup Guide**: [GREEN_CORRIDOR_SETUP.md](GREEN_CORRIDOR_SETUP.md)
- **Quick Start Guide**: [QUICK_START_GREEN_CORRIDOR.md](QUICK_START_GREEN_CORRIDOR.md)
- **Database Schema**: [database/init.sql](database/init.sql)
- **Test Suite**: [backend/test_green_corridor.py](backend/test_green_corridor.py)

## 🤝 Contributing

This is a complete implementation of the Green Corridor system. To extend:

1. Add multiple traffic light locations
2. Implement real-time GPS tracking
3. Add dashboard for traffic control center
4. Integrate with mapping APIs
5. Add analytics and reporting

## 📄 License

This project is part of an Emergency Traffic Control System implementation.

## 🎉 Acknowledgments

Built with:
- FastAPI (Python web framework)
- Next.js (React framework)
- Supabase (PostgreSQL database)
- HiveMQ (MQTT broker)
- ESP32 (IoT hardware)

---

## ✅ Implementation Status

**All three modules are complete and functional!**

- ✅ **Module 1**: Authentication & Database (Supabase)
- ✅ **Module 2**: MQTT & Proximity Logic (FastAPI)
- ✅ **Module 3**: Hardware Integration (ESP32 C++)

**Ready to deploy! 🚀**
