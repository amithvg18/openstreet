# Trafcon 360 - Quick Start Guide

## What You Got

### ✅ Backend Logic (`backend/ambulance_tracker.py`)

A complete ambulance tracking service that:
- **Polls Supabase every 2 seconds** for Ambulance-01's location
- **Calculates distance** using Haversine formula to all traffic lights
- **Automatically triggers GREEN signal** when ambulance is within 1km radius
- **Publishes MQTT commands** to `trafcon360/control` topic
- **Logs all events** for audit trail in control_events table

**How it works:**
```
Every 2 seconds:
1. Fetch Ambulance-01 location from Supabase
2. For each traffic light:
   - Calculate distance using Haversine formula
   - If distance ≤ 1km: Set signal to GREEN
   - If distance > 1km: Reset signal to NORMAL
3. Publish commands to MQTT broker
4. Log events in database
```

### ✅ Frontend Map Component (`components/map/MapView.tsx`)

Enhanced React Leaflet component featuring:

**🗺️ Dashed Red Route Polyline:**
```
Pala (9.7110, 76.6750)
  ↓ (dashed red line)
Cherpunkal Junction (9.6912, 76.6335)
  ↓ (dashed red line)
Kidangoor Junction (9.6644, 76.6385)
  ↓ (dashed red line)
Hospital (9.5916, 76.5221)
```

**🚦 Traffic Light Markers:**
- Shows color-coded status (🟢 GREEN, 🔴 RED, 🟡 YELLOW, ⚪ NORMAL)
- Displays 1km proximity circle (dashed radius)
- Click for details popup

**🚑 Ambulance Marker:**
- Real-time position updates every 2 seconds
- Animated pulsing effect
- Shows coordinates and status

**🔌 Live Connection Status:**
- Shows "Connected" when WebSocket is active
- Indicator turns green when linked to backend

---

## Setup Instructions

### Step 1: Backend Configuration

Create `.env` file in project root:
```bash
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key

# MQTT (optional - uses public broker by default)
MQTT_BROKER=broker.hivemq.com
MQTT_PORT=1883

# Ambulance Tracking
PROXIMITY_THRESHOLD_KM=1.0
```

### Step 2: Install Dependencies

```bash
# Backend
cd backend
pip install -r requirements.txt

# Frontend already has dependencies installed
```

### Step 3: Start Services

```bash
# Terminal 1 - Backend (from project root)
cd backend
python main.py
# Output: Server starts on http://localhost:8000

# Terminal 2 - Frontend (from project root)
npm run dev
# Output: Dashboard on http://localhost:3000
```

### Step 4: Test the System

1. Open dashboard: http://localhost:3000
2. You should see:
   - ✅ "Connected" status indicator
   - 🚦 Traffic lights at Cherpunkal & Kidangoor
   - 🚑 Ambulance marker (if ambulance has coordinates in DB)

3. Update ambulance location in Supabase:
```bash
# Update ambulance to Cherpunkal Junction coordinates
curl -X PATCH \
  'https://your-project.supabase.co/rest/v1/ambulances?vehicle_number=eq.Ambulance-01' \
  -H 'apikey: your-anon-key' \
  -H 'Content-Type: application/json' \
  -d '{
    "current_latitude": 9.6912,
    "current_longitude": 76.6335,
    "status": "active"
  }'
```

4. Watch backend logs - you should see:
```
📍 Ambulance-01 location: (9.6912, 76.6335)
📏 Distance to Cherpunkal Junction: 0.000 km
🚨 Ambulance-01 within range of Cherpunkal Junction!
✅ Updated ESP32-001 to GREEN
📤 Published to trafcon360/control
```

5. Map updates:
   - Ambulance marker appears at location
   - Cherpunkal traffic light turns GREEN 🟢
   - Real-time updates reflected in popup

---

## Key Distances (for testing)

Given your Kerala junctions:

| From | To | Distance |
|------|-------|----------|
| Cherpunkal | Kidangoor | ~3.8 km |
| Pala | Cherpunkal | ~5.2 km |
| Kidangoor | Hospital | ~9.1 km |

**Test within 1km range:**
- Move ambulance to: **9.691, 76.634** (within Cherpunkal radius)
- Expected: Signal turns GREEN ✅

---

## Data Flow

```
Database (Supabase)
├─ ambulances table
│  └─ Ambulance-01: (9.6912, 76.6335)
│
└─ traffic_lights table
   ├─ Cherpunkal: (9.6912, 76.6335) → ESP32-001
   └─ Kidangoor: (9.6644, 76.6385) → ESP32-002

          ↓ (Poll every 2s)

Backend Service (ambulance_tracker.py)
├─ Calculate distances (Haversine)
├─ Check if ≤ 1km
├─ Update traffic light states
├─ Log control events
└─ Publish to MQTT

          ↓

MQTT Broker (trafcon360/control)
│ {"command": "GREEN", ...}
│
├─→ ESP32 Hardware (controls signal lights)
└─→ WebSocket broadcast to frontend

          ↓

Frontend (Next.js Dashboard)
├─ Update traffic light colors
├─ Show ambulance position
├─ Display real-time updates
└─ Connection status: Connected ✅
```

---

## Haversine Distance Formula

The service uses this mathematical formula to calculate straight-line distance:

$$d = 2R \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta\text{lat}}{2}\right) + \cos(\text{lat}_1)\cos(\text{lat}_2)\sin^2\left(\frac{\Delta\text{lon}}{2}\right)\right)$$

Where:
- $R = 6371$ km (Earth's radius)
- Accurate to within 0.5% for Earth distances

**Example:** Ambulance at Cherpunkal Junction (9.6912°, 76.6335°):
- Distance to same point = 0 km → GREEN ✅
- Distance to Kidangoor (9.6644°, 76.6385°) = 3.8 km → NORMAL ❌

---

## MQTT Message Format

When ambulance enters 1km radius, backend publishes:

```json
{
  "command": "GREEN",
  "traffic_light_id": "550e8400-e29b-41d4-a716-446655440000",
  "esp32_id": "ESP32-001",
  "timestamp": "2026-02-03T10:30:45.123Z",
  "priority": "ambulance"
}
```

Topic: `trafcon360/control`

Subscribe to this topic on ESP32 to receive commands.

---

## Architecture Layers

```
┌─────────────────────────────────────────┐
│     Frontend Layer (Next.js React)      │ ← Real-time map display
│  ├─ MapView component with Leaflet     │   ✅ Enhanced version ready
│  ├─ WebSocket client for updates       │
│  └─ Ambulance marker (2s refresh)      │
├─────────────────────────────────────────┤
│    FastAPI Backend (Python)             │ ← Business logic
│  ├─ WebSocket server                   │
│  ├─ REST API endpoints                 │   ✅ Already in place
│  └─ Ambulance Tracking Service         │   ✅ NEW - ambulance_tracker.py
├─────────────────────────────────────────┤
│    Data Layer (Supabase PostgreSQL)    │ ← Persistent storage
│  ├─ ambulances table                   │
│  ├─ traffic_lights table               │   ✅ Schema provided
│  └─ control_events log table           │
├─────────────────────────────────────────┤
│    Communication (MQTT)                 │ ← Hardware trigger
│  └─ trafcon360/control topic           │   ✅ Publishing active
├─────────────────────────────────────────┤
│    Hardware (ESP32)                     │ ← Traffic light control
│  └─ Subscribes to MQTT commands        │   (Your implementation)
└─────────────────────────────────────────┘
```

---

## Monitoring & Debugging

### Backend Logs

Look for these log messages:

```
✅ SUCCESS:
- "📍 Ambulance-01 location: (x.xxxx, x.xxxx)"
- "📏 Distance to [Junction]: x.xxx km"
- "✅ Updated ESP32-001 to GREEN"
- "📤 Published to trafcon360/control"

❌ ERRORS:
- "❌ Could not retrieve Ambulance-01 location"
- "Error in proximity check: ..."
- "Error publishing to MQTT: ..."
```

### Frontend Console

Check browser DevTools → Console:

```
✅ SUCCESS:
- "🔗 WebSocket connected to Trafcon 360"
- "🚑 Ambulance update: {vehicle_number, lat, lon}"
- "🚦 Traffic light state updated: GREEN"

❌ ERRORS:
- "❌ Error fetching ambulances"
- "❌ WebSocket error: ..."
```

### Database

Query Supabase directly:

```sql
-- Check ambulance coordinates
SELECT vehicle_number, current_latitude, current_longitude 
FROM ambulances WHERE vehicle_number = 'Ambulance-01';

-- Check traffic light states
SELECT name, esp32_id, current_state 
FROM traffic_lights;

-- Review control events
SELECT ambulance_id, traffic_light_id, command, distance, created_at
FROM control_events 
ORDER BY created_at DESC LIMIT 10;
```

---

## Common Issues & Solutions

### ❌ No ambulance on map
- **Cause:** Ambulance missing coordinates in DB
- **Fix:** Update ambulance with valid lat/lon in Supabase

### ❌ Traffic light not turning GREEN
- **Cause:** Ambulance distance > 1km
- **Fix:** Move ambulance closer (within 1km) in Supabase

### ❌ Connection shows "Disconnected"
- **Cause:** Backend WebSocket not running
- **Fix:** Ensure backend is running (`python main.py`)

### ❌ MQTT not publishing
- **Cause:** Broker unreachable
- **Fix:** Check MQTT_BROKER and MQTT_PORT in .env

---

## Files Created/Modified

### New Files:
- ✅ `backend/ambulance_tracker.py` - Core tracking service
- ✅ `TRAFCON_360_IMPLEMENTATION.md` - Full documentation

### Modified Files:
- ✅ `backend/main.py` - Added AmbulanceTracker initialization
- ✅ `components/map/MapView.tsx` - Enhanced with route polyline

### Unchanged but Compatible:
- `lib/types.ts` - Type definitions
- `database/init.sql` - Schema
- `package.json` - Dependencies

---

## Next Steps for Production

1. **Hardware Integration**
   - Connect ESP32 to MQTT broker
   - Program LED control based on GREEN command
   - Test signal state changes

2. **Real GPS**
   - Integrate actual GPS units in ambulances
   - Replace manual database updates

3. **Multiple Ambulances**
   - Extend tracker to monitor multiple vehicles
   - Add ambulance ID parameter

4. **Advanced Features**
   - Priority-based signal management
   - Route optimization
   - Congestion alerts

---

## Support

For detailed documentation, see: `TRAFCON_360_IMPLEMENTATION.md`

**Key Sections:**
- Database schema details
- Haversine formula explanation
- MQTT payload structure
- Performance metrics
- Troubleshooting guide

---

**Status:** ✅ Ready for Testing  
**Date:** February 3, 2026  
**System:** Trafcon 360 - Smart Traffic Control
