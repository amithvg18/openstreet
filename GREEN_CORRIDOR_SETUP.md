# 🚨 Green Corridor Emergency System - Implementation Guide

This document provides a complete guide for the Green Corridor emergency system that connects your Next.js web app to ESP32 hardware via MQTT.

## 📋 Table of Contents
1. [System Overview](#system-overview)
2. [Prerequisites](#prerequisites)
3. [Module 1: Database & Authentication](#module-1-database--authentication)
4. [Module 2: Backend MQTT Integration](#module-2-backend-mqtt-integration)
5. [Module 3: ESP32 Hardware Setup](#module-3-esp32-hardware-setup)
6. [Testing Guide](#testing-guide)
7. [API Reference](#api-reference)

---

## 🎯 System Overview

The Green Corridor system enables emergency vehicles (ambulances, fire trucks) to automatically control traffic lights when they approach within 1km, creating a clear path.

**Architecture:**
```
Emergency Vehicle (Web App) 
    ↓ Location Update
FastAPI Backend 
    ↓ Calculate Distance
    ↓ Check Vehicle Type
MQTT Broker (HiveMQ)
    ↓ Publish Command
ESP32 Traffic Light Controller
    ↓ Control LEDs
```

---

## 🔧 Prerequisites

### Backend Requirements
- Python 3.8+
- FastAPI
- Supabase account
- MQTT broker access (HiveMQ)

### Frontend Requirements
- Node.js 16+
- Next.js 13+
- React

### Hardware Requirements
- ESP32 Development Board
- 2x LEDs (Green & Red)
- 2x 220Ω Resistors
- Breadboard & Jumper Wires
- WiFi Network

---

## 📦 Module 1: Database & Authentication

### 1.1 Database Schema (Supabase)

The `profiles` table has been created in `database/init.sql`:

```sql
CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    vehicle_id TEXT UNIQUE,
    vehicle_type TEXT CHECK (vehicle_type IN ('ambulance', 'firetruck', 'navigation_details')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### 1.2 Run Database Migration

1. **Login to Supabase Dashboard**: https://app.supabase.com
2. **Navigate to SQL Editor**
3. **Execute** the SQL from `database/init.sql`
4. **Verify** the `profiles` table exists

### 1.3 Configure Supabase Environment Variables

Create a `.env` file in the `backend/` directory:

```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key-here
```

**How to get these values:**
1. Go to Supabase Project Settings
2. Navigate to API section
3. Copy `URL` and `anon public` key

---

## 🔌 Module 2: Backend MQTT Integration

### 2.1 Install Dependencies

```bash
cd backend
pip install -r requirements.txt
```

This installs:
- `fastapi-mqtt` - MQTT client for FastAPI
- `supabase` - Python client for Supabase
- `pydantic` - Data validation

### 2.2 Backend Endpoints

#### **POST /register** - Register Emergency Vehicle
```json
{
  "email": "ambulance1@hospital.com",
  "password": "secure_password",
  "vehicle_id": "KA-01-EM-1234",
  "vehicle_type": "ambulance"
}
```

**Response:**
```json
{
  "success": true,
  "user_id": "uuid-here",
  "email": "ambulance1@hospital.com",
  "vehicle_type": "ambulance",
  "message": "Registration successful"
}
```

#### **POST /update-location** - Update Vehicle Location
```json
{
  "user_id": "uuid-from-registration",
  "lat": 12.9716,
  "lon": 77.5946
}
```

**Response (Green Corridor Active):**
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
  "distance_km": 2.5,
  "vehicle_type": "ambulance",
  "mqtt_message": "NORMAL_FLOW"
}
```

### 2.3 MQTT Configuration

The backend connects to **HiveMQ Public Broker**:
- **Broker**: `broker.hivemq.com`
- **Port**: `1883`
- **Topic**: `trafcon360/control`

**Messages Published:**
- `LANE_1_GREEN` - Activate Green Corridor
- `NORMAL_FLOW` - Resume normal traffic

### 2.4 Start the Backend

```bash
cd backend
python main.py
```

Backend runs on: `http://localhost:3001`

---

## 🔴🟢 Module 3: ESP32 Hardware Setup

### 3.1 Hardware Connections

**LED Wiring:**
```
ESP32 GPIO 12 → 220Ω Resistor → Green LED → GND
ESP32 GPIO 13 → 220Ω Resistor → Red LED → GND
```

**Circuit Diagram:**
```
        ESP32
          |
    GPIO 12 ---- [220Ω] ---- [Green LED] ---- GND
          |
    GPIO 13 ---- [220Ω] ---- [Red LED] ---- GND
```

### 3.2 Arduino IDE Setup

1. **Install Arduino IDE**: https://www.arduino.cc/en/software
2. **Install ESP32 Board Support**:
   - Go to File → Preferences
   - Add to "Additional Boards Manager URLs":
     ```
     https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
     ```
   - Go to Tools → Board → Boards Manager
   - Search "ESP32" and install

3. **Install Required Libraries**:
   - Go to Sketch → Include Library → Manage Libraries
   - Install: `PubSubClient` by Nick O'Leary

### 3.3 Configure ESP32 Code

Open `esp32/green_corridor.ino` and update:

```cpp
// WiFi credentials
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// Unique client ID (change if using multiple ESP32s)
const char* client_id = "ESP32_TrafficLight_001";
```

### 3.4 Upload to ESP32

1. Connect ESP32 via USB
2. Select Board: **Tools → Board → ESP32 Dev Module**
3. Select Port: **Tools → Port → (Your ESP32 Port)**
4. Click **Upload** ✓

### 3.5 Monitor Serial Output

Open Serial Monitor (Tools → Serial Monitor, 115200 baud):

```
=== ESP32 Green Corridor Traffic Light ===

Connecting to WiFi: YourWiFi
.....
✓ WiFi connected!
IP Address: 192.168.1.100

Connecting to MQTT broker... ✓ Connected!
✓ Subscribed to topic: trafcon360/control
Setup complete!
```

---

## 🧪 Testing Guide

### Test 1: Registration Flow

1. **Start Backend**:
   ```bash
   cd backend
   python main.py
   ```

2. **Open Frontend**: Navigate to `/login`

3. **Click "Register" Tab**

4. **Fill Registration Form**:
   - Email: `test@ambulance.com`
   - Password: `test123`
   - Vehicle ID: `KA-01-TEST-001`
   - Vehicle Type: `Ambulance`

5. **Submit** - Should see success message

### Test 2: Green Corridor Activation

#### Option A: Using cURL

```bash
# Register user (save the user_id from response)
curl -X POST http://localhost:3001/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ambulance@test.com",
    "password": "test123",
    "vehicle_id": "KA-01-TEST-999",
    "vehicle_type": "ambulance"
  }'

# Update location (within 1km of traffic light)
curl -X POST http://localhost:3001/update-location \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "YOUR_USER_ID_HERE",
    "lat": 12.9716,
    "lon": 77.5946
  }'
```

#### Option B: Using Python

```python
import requests

# Register
response = requests.post('http://localhost:3001/register', json={
    "email": "ambulance@test.com",
    "password": "test123",
    "vehicle_id": "KA-01-TEST-999",
    "vehicle_type": "ambulance"
})
user_id = response.json()['user_id']

# Trigger Green Corridor (distance < 1km)
response = requests.post('http://localhost:3001/update-location', json={
    "user_id": user_id,
    "lat": 12.9716,  # Very close to traffic light
    "lon": 77.5946
})
print(response.json())  # Should show GREEN_CORRIDOR_ACTIVE

# Test Normal Flow (distance > 1km)
response = requests.post('http://localhost:3001/update-location', json={
    "user_id": user_id,
    "lat": 13.0000,  # Far from traffic light
    "lon": 77.6000
})
print(response.json())  # Should show NORMAL_FLOW
```

### Test 3: ESP32 LED Response

**Expected Behavior:**

1. **Green Corridor Active** (distance < 1km):
   - ✅ Green LED turns ON
   - ❌ Red LED turns OFF
   - Serial Monitor shows: "🚨 GREEN CORRIDOR ACTIVATED!"

2. **Normal Flow** (distance > 1km):
   - ❌ Green LED turns OFF
   - ✅ Red LED turns ON
   - Serial Monitor shows: "🔴 Normal traffic flow resumed"

---

## 🔥 Troubleshooting

### Backend Issues

**Issue**: "Module 'fastapi_mqtt' not found"
```bash
pip install fastapi-mqtt
```

**Issue**: "Supabase connection failed"
- Verify `.env` file has correct `SUPABASE_URL` and `SUPABASE_KEY`
- Check internet connection
- Verify Supabase project is active

### ESP32 Issues

**Issue**: WiFi not connecting
- Double-check SSID and password
- Ensure ESP32 is within WiFi range
- Try 2.4GHz network (ESP32 doesn't support 5GHz)

**Issue**: MQTT connection fails
- Check internet connection
- Try public MQTT broker: `test.mosquitto.org`
- Increase connection timeout

**Issue**: LEDs not working
- Verify GPIO pin connections (12 for Green, 13 for Red)
- Check resistor values (220Ω recommended)
- Test LEDs with simple blink sketch

---

## 🚀 Deployment Checklist

### Production Setup

- [ ] Replace Supabase credentials in `.env`
- [ ] Update MQTT broker to private/secured broker
- [ ] Add authentication to MQTT connection
- [ ] Configure traffic light coordinates in backend
- [ ] Set up SSL/TLS for API endpoints
- [ ] Add rate limiting to prevent abuse
- [ ] Implement user session management
- [ ] Add database indexes for performance
- [ ] Set up monitoring and logging
- [ ] Create backup strategy for database

---

## 📚 API Reference

### Authentication

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/register` | POST | Register emergency vehicle |

### Location Updates

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/update-location` | POST | Update vehicle location and trigger corridor |

### MQTT Topics

| Topic | Direction | Messages |
|-------|-----------|----------|
| `trafcon360/control` | Backend → ESP32 | `LANE_1_GREEN`, `NORMAL_FLOW` |

---

## 🎓 How It Works

### Distance Calculation (Haversine Formula)

The backend uses the Haversine formula to calculate the distance between the vehicle and traffic light:

```python
def calculate_haversine_distance(lat1, lon1, lat2, lon2):
    R = 6371  # Earth's radius in km
    
    # Convert to radians
    lat1_rad = radians(lat1)
    lat2_rad = radians(lat2)
    delta_lat = radians(lat2 - lat1)
    delta_lon = radians(lon2 - lon1)
    
    # Haversine formula
    a = sin(delta_lat/2)**2 + cos(lat1_rad) * cos(lat2_rad) * sin(delta_lon/2)**2
    c = 2 * atan2(sqrt(a), sqrt(1-a))
    
    distance = R * c
    return distance
```

### Decision Logic

```
IF distance < 1.0 km AND vehicle_type IN ['ambulance', 'firetruck']:
    PUBLISH "LANE_1_GREEN" to MQTT
    RETURN "GREEN_CORRIDOR_ACTIVE"
ELSE:
    PUBLISH "NORMAL_FLOW" to MQTT
    RETURN "NORMAL_FLOW"
```

---

## 📞 Support

For issues or questions:
1. Check the troubleshooting section
2. Review ESP32 serial monitor output
3. Check backend logs for errors
4. Verify all environment variables are set

---

## ✅ Implementation Complete!

All three modules have been successfully implemented:
- ✅ Module 1: Authentication & Database with Supabase
- ✅ Module 2: FastAPI Backend with MQTT Integration
- ✅ Module 3: ESP32 Hardware Controller

**Happy Building! 🚀**
