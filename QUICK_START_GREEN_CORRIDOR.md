# 🚀 Green Corridor - Quick Start Guide

Get your Green Corridor emergency system running in 10 minutes!

## ⚡ Prerequisites Check

- [x] Python 3.8+ installed
- [x] Node.js 16+ installed
- [x] Supabase account created
- [x] ESP32 board with Arduino IDE
- [x] WiFi network available

---

## 📝 Step 1: Database Setup (3 minutes)

1. **Login to Supabase**: https://app.supabase.com
2. **Navigate to SQL Editor**
3. **Copy and execute** the SQL from `database/init.sql`
4. **Get your credentials**:
   - Go to Project Settings → API
   - Copy `URL` and `anon public` key

---

## 🔧 Step 2: Backend Setup (3 minutes)

```bash
# Navigate to backend folder
cd backend

# Create environment file
cp .env.template .env

# Edit .env with your Supabase credentials
# SUPABASE_URL=https://your-project.supabase.co
# SUPABASE_KEY=your-anon-key-here

# Install dependencies
pip install -r requirements.txt

# Start the backend
python main.py
```

**Backend should be running on**: `http://localhost:3001`

---

## 💻 Step 3: Frontend Setup (2 minutes)

```bash
# In a new terminal, navigate to project root
cd e:\project

# Install dependencies (if not already done)
npm install

# Start Next.js development server
npm run dev
```

**Frontend should be running on**: `http://localhost:3000`

---

## 🔴🟢 Step 4: ESP32 Setup (2 minutes)

### Hardware Connections
```
ESP32 GPIO 12 → [220Ω Resistor] → Green LED → GND
ESP32 GPIO 13 → [220Ω Resistor] → Red LED → GND
```

### Upload Code

1. Open `esp32/green_corridor.ino` in Arduino IDE
2. **Update WiFi credentials**:
   ```cpp
   const char* ssid = "YOUR_WIFI_SSID";
   const char* password = "YOUR_WIFI_PASSWORD";
   ```
3. **Select Board**: Tools → Board → ESP32 Dev Module
4. **Select Port**: Tools → Port → (Your ESP32)
5. **Upload** ✓
6. **Open Serial Monitor** (115200 baud)

---

## 🧪 Step 5: Test the System!

### Option A: Using Web Interface

1. Navigate to: `http://localhost:3000/login`
2. Click **"Register"** tab
3. Fill the form:
   - Email: `ambulance@test.com`
   - Password: `test123`
   - Vehicle ID: `KA-01-TEST-001`
   - Vehicle Type: `Ambulance`
4. Click **"Register Vehicle"**

### Option B: Using Test Script

```bash
# In backend folder
cd backend
python test_green_corridor.py
```

### ✅ Expected Results

**Test 1: Green Corridor (Vehicle within 1km)**
- Backend returns: `"status": "GREEN_CORRIDOR_ACTIVE"`
- ESP32 Serial: `🚨 GREEN CORRIDOR ACTIVATED!`
- Hardware: 🟢 Green LED ON, 🔴 Red LED OFF

**Test 2: Normal Flow (Vehicle beyond 1km)**
- Backend returns: `"status": "NORMAL_FLOW"`
- ESP32 Serial: `🔴 Normal traffic flow resumed`
- Hardware: 🔴 Red LED ON, 🟢 Green LED OFF

---

## 📊 System Architecture

```
┌─────────────────┐
│  Web Frontend   │  (Next.js)
│  /login page    │
└────────┬────────┘
         │ HTTP POST /register
         │ HTTP POST /update-location
         ▼
┌─────────────────┐
│  FastAPI Backend│  (Python)
│  Port: 3001     │
└────────┬────────┘
         │ Calculate Distance
         │ Check Vehicle Type
         ▼
┌─────────────────┐
│  MQTT Broker    │  (HiveMQ)
│  Topic: trafcon360/control
└────────┬────────┘
         │ MQTT Messages:
         │ - LANE_1_GREEN
         │ - NORMAL_FLOW
         ▼
┌─────────────────┐
│  ESP32 + LEDs   │  (Hardware)
│  GPIO 12: Green │
│  GPIO 13: Red   │
└─────────────────┘
```

---

## 🔥 Troubleshooting

### Backend won't start
```bash
# Check if port 3001 is available
netstat -ano | findstr :3001

# If occupied, kill the process or change port in main.py
```

### ESP32 not connecting to WiFi
- Verify SSID and password
- Use 2.4GHz WiFi (ESP32 doesn't support 5GHz)
- Check WiFi signal strength

### MQTT not working
- Verify internet connection on ESP32
- Check HiveMQ broker status: https://www.hivemq.com/mqtt/public-mqtt-broker/
- View ESP32 serial monitor for connection logs

### LEDs not responding
- Verify wiring (GPIO 12 = Green, GPIO 13 = Red)
- Check resistor values (220Ω)
- Test with simple blink sketch first

---

## 📚 API Endpoints

### Register Vehicle
```bash
POST http://localhost:3001/register
Content-Type: application/json

{
  "email": "ambulance@hospital.com",
  "password": "secure_password",
  "vehicle_id": "KA-01-EM-1234",
  "vehicle_type": "ambulance"
}
```

### Update Location
```bash
POST http://localhost:3001/update-location
Content-Type: application/json

{
  "user_id": "uuid-from-registration",
  "lat": 12.9716,
  "lon": 77.5946
}
```

---

## 📦 What's Included

✅ **Module 1: Database & Authentication**
- `database/init.sql` - Profiles table schema
- `backend/main.py` - Registration endpoint with Supabase
- `app/login/page.tsx` - Registration form with vehicle details

✅ **Module 2: MQTT & Proximity Logic**
- `backend/main.py` - FastAPI with fastapi-mqtt
- `backend/requirements.txt` - Updated dependencies
- `/update-location` endpoint with Haversine distance calculation

✅ **Module 3: ESP32 Hardware**
- `esp32/green_corridor.ino` - Complete Arduino sketch
- MQTT subscriber with LED control
- Serial debugging output

---

## 🎓 Next Steps

1. **Customize traffic light location** in `backend/main.py`:
   ```python
   TRAFFIC_LIGHT_LAT = 12.9716  # Your location
   TRAFFIC_LIGHT_LON = 77.5946
   ```

2. **Adjust proximity threshold** (default: 1km):
   ```python
   PROXIMITY_THRESHOLD_KM = 1.0  # Change as needed
   ```

3. **Add multiple traffic lights**:
   - Extend the logic to check multiple locations
   - Use traffic_lights table from database

4. **Secure MQTT connection**:
   - Switch to private MQTT broker
   - Add authentication

5. **Deploy to production**:
   - Use environment variables
   - Add SSL/TLS
   - Implement rate limiting

---

## 📞 Need Help?

Refer to the detailed documentation:
- 📖 **Full Guide**: `GREEN_CORRIDOR_SETUP.md`
- 🧪 **Test Script**: `backend/test_green_corridor.py`
- ⚙️ **Environment Template**: `backend/.env.template`

---

## ✅ You're Ready!

Your Green Corridor emergency system is now operational! 🚀

**Test it by**:
1. Registering a vehicle
2. Sending location updates
3. Watching the ESP32 LEDs respond

**Happy Testing! 🚨🟢🔴**
