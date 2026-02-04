# Trafcon 360 - Road-Following Navigation Setup

## Overview

Your Trafcon 360 system now uses **Leaflet Routing Machine** to display real-time road-following navigation from the ambulance's current position to the hospital, following the actual SH1 road network in Kerala.

## Key Features

### 1. **Dynamic Road Routing**
- Uses OSRM (Open Source Routing Machine) to snap the path to actual roads
- Route automatically updates as Ambulance-01 moves
- Path "shortens" dynamically as the ambulance progresses toward the hospital

### 2. **Live Waypoint Tracking**
- **Start Point**: Ambulance-01's current GPS position (updates every 2 seconds)
- **Waypoint 1**: Cherpunkal Junction (9.6897, 76.6331)
- **Waypoint 2**: Kidangoor Junction (9.6642, 76.6387)
- **End Point**: Hospital (9.5916, 76.5221)

### 3. **Visual Styling**
- **Route Line**: Thick blue (#3b82f6), semi-transparent (opacity 0.8), 6px width
- **Instruction Box**: Hidden (`.leaflet-routing-container` set to `display: none`)
- **Junction Markers**: Blue numbered circles (1, 2) and red hospital marker (🏥)

---

## Quick Start

### Step 1: Initialize Ambulance Position

```bash
cd backend
python initialize_ambulance.py
```

This places Ambulance-01 at the **Pala starting point** (9.7105, 76.6745).

### Step 2: Start Backend (in separate terminal)

```bash
conda activate "C:\Users\AMITHVG\original"
cd backend
python main.py
```

Backend will:
- Poll Ambulance-01 location every 2 seconds
- Calculate Haversine distance to traffic lights
- Trigger `GREEN` state when within 1km of junctions
- Publish to MQTT topic: `trafcon360/control`

### Step 3: Start Frontend (in separate terminal)

```bash
cd e:\project
npm run dev
```

Frontend will be available at: **http://localhost:3000**

### Step 4: Simulate Ambulance Movement

```bash
cd backend
python simulate_route.py
```

This simulates the ambulance journey:
- **Pala** → **Cherpunkal** → **Kidangoor** → **Hospital**
- Updates every 5 seconds
- Total journey: 12 waypoints

---

## How It Works

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│              Ambulance GPS Position                      │
│              (Supabase: ambulances table)                │
└─────────────────┬───────────────────────────────────────┘
                  │
                  ├──> Frontend Map (every 2s)
                  │    └─> RoutingMachine Component
                  │        ├─> OSRM API: Calculate road path
                  │        ├─> startCoords: [amb_lat, amb_lon]
                  │        ├─> waypoints: [Cherpunkal, Kidangoor]
                  │        └─> endCoords: Hospital
                  │
                  └──> Backend Tracker (every 2s)
                       ├─> Haversine distance to junctions
                       ├─> If distance < 1km: Set GREEN
                       └─> Publish MQTT: trafcon360/control
```

### Dynamic Routing Logic

**RoutingMachine Component** (`components/map/RoutingMachine.tsx`):
```typescript
const routePoints = [
  L.latLng(startCoords[0], startCoords[1]),  // Live ambulance position
  L.latLng(9.6897, 76.6331),                // Cherpunkal Junction
  L.latLng(9.6642, 76.6387),                // Kidangoor Junction
  L.latLng(9.5916, 76.5221)                 // Hospital
];
```

As the ambulance moves:
1. **Frontend** fetches new coordinates from `/api/ambulances`
2. **RoutingMachine** detects position change via React useEffect
3. **OSRM API** recalculates the road path from new position
4. **Map updates** showing shortened route to hospital

---

## Backend Compatibility

### Distance Calculation

The backend continues to use **Haversine formula** for proximity detection:

```python
def calculate_haversine_distance(lat1, lon1, lat2, lon2):
    R = 6371  # Earth radius in km
    # ... Haversine calculation
    return distance_km
```

**Why Haversine?**
- Fast calculation (~1ms)
- Accurate for 1km proximity detection
- No API dependency
- Works offline

### Traffic Light Triggers

When ambulance is within 1km of a junction:
```python
if distance_km <= 1.0:
    # Update traffic_lights.current_state = 'GREEN'
    # Publish MQTT: {"command": "GREEN", "esp32_id": "ESP32-001"}
    # Log event in control_events table
```

---

## Configuration

### Modify Route Waypoints

Edit `components/map/MapView.tsx`:
```typescript
const CHERPUNKAL_JUNCTION: [number, number] = [9.6897, 76.6331];
const KIDANGOOR_JUNCTION: [number, number] = [9.6642, 76.6387];
const HOSPITAL_END: [number, number] = [9.5916, 76.5221];
```

### Change Route Line Styling

Edit `components/map/RoutingMachine.tsx`:
```typescript
lineOptions: {
  styles: [{
    color: '#3b82f6',      // Blue color
    opacity: 0.8,          // 80% opacity
    weight: 6              // 6px thickness
  }]
}
```

### Adjust Routing Engine

Default: OSRM public server
```typescript
router: L.Routing.osrmv1({
  serviceUrl: 'https://router.project-osrm.org/route/v1',
  profile: 'driving',
  timeout: 30000
})
```

For private OSRM server:
```typescript
router: L.Routing.osrmv1({
  serviceUrl: 'http://your-osrm-server.com/route/v1',
  profile: 'driving'
})
```

---

## Testing & Verification

### Test 1: Static Route Display

1. Start backend and frontend
2. Run: `python backend/initialize_ambulance.py`
3. Open: http://localhost:3000
4. **Expected**: Blue road-following route from Pala to Hospital

### Test 2: Dynamic Route Update

1. Keep frontend running
2. Run: `python backend/simulate_route.py`
3. Watch the map
4. **Expected**: 
   - Route starts from Pala
   - As ambulance moves, route shortens
   - Path follows actual roads (not straight lines)

### Test 3: Traffic Light Triggers

1. Monitor backend terminal
2. Run simulator
3. **Expected logs**:
```
📍 Ambulance-01 at Approaching Cherpunkal: (9.6950, 76.6500)
📏 Distance to Cherpunkal Junction: 0.850 km
🚨 Ambulance-01 within range of Cherpunkal Junction!
✅ Updated ESP32-001 to GREEN
```

---

## API Reference

### OSRM Routing API

**Endpoint**: `https://router.project-osrm.org/route/v1`

**Request Format**:
```
GET /route/v1/driving/76.6745,9.7105;76.6331,9.6897;76.6387,9.6642;76.5221,9.5916
```

**Response**: GeoJSON with road coordinates

### Leaflet Routing Machine

**Documentation**: https://www.liedman.net/leaflet-routing-machine/

**Key Options**:
- `waypoints`: Array of L.LatLng objects
- `router`: Routing engine (OSRM, Mapbox, GraphHopper)
- `lineOptions`: Route line styling
- `createMarker`: Custom marker function (we return `null` to hide)

---

## Troubleshooting

### Route Not Displaying

**Check**:
1. Ambulance-01 has valid coordinates: `SELECT * FROM ambulances WHERE vehicle_number = 'Ambulance-01'`
2. Browser console for OSRM errors
3. Network tab: Check if OSRM API calls succeed

**Fix**:
```bash
python backend/initialize_ambulance.py
```

### Route Instruction Box Showing

**Check**: `app/globals.css` has:
```css
.leaflet-routing-container {
  display: none !important;
}
```

**Fix**: Clear browser cache and refresh

### Backend Not Triggering GREEN

**Check**:
1. Backend logs show distance calculations
2. Traffic lights exist in database
3. Proximity threshold is 1.0 km

**Fix**:
```sql
-- Verify traffic lights
SELECT * FROM traffic_lights;

-- Check ambulance position
SELECT vehicle_number, current_latitude, current_longitude, status 
FROM ambulances 
WHERE vehicle_number = 'Ambulance-01';
```

---

## Performance

- **Route Calculation**: ~500-1000ms (OSRM API)
- **Frontend Update**: Every 2 seconds
- **Backend Polling**: Every 2 seconds
- **Haversine Distance**: < 5ms per junction

---

## Production Considerations

### 1. OSRM Server

**Recommendation**: Self-host OSRM for:
- Better performance
- No rate limits
- Offline capability
- India-specific maps

**Setup**:
```bash
docker run -t -v "${PWD}:/data" osrm/osrm-backend osrm-extract -p /opt/car.lua /data/india-latest.osm.pbf
docker run -t -v "${PWD}:/data" osrm/osrm-backend osrm-partition /data/india-latest.osrm
docker run -t -v "${PWD}:/data" osrm/osrm-backend osrm-customize /data/india-latest.osrm
docker run -t -i -p 5000:5000 -v "${PWD}:/data" osrm/osrm-backend osrm-routed --algorithm mld /data/india-latest.osrm
```

### 2. Caching

Implement route caching:
```typescript
const routeCache = new Map<string, any>();
const cacheKey = `${start[0]},${start[1]}-${end[0]},${end[1]}`;
```

### 3. Fallback

If OSRM fails, fallback to straight polyline:
```typescript
if (routingError) {
  return <Polyline positions={[start, ...waypoints, end]} />;
}
```

---

## Files Modified

1. **`components/map/RoutingMachine.tsx`** - New routing component
2. **`components/map/MapView.tsx`** - Updated to use RoutingMachine
3. **`app/globals.css`** - Hide instruction box styling
4. **`backend/initialize_ambulance.py`** - Initialize ambulance at Pala
5. **`backend/simulate_route.py`** - Simulate journey along route
6. **`package.json`** - Added leaflet-routing-machine dependency

---

## Next Steps

1. **Real GPS Integration**: Replace simulator with actual GPS device
2. **Multiple Ambulances**: Extend routing for multiple vehicles
3. **ETA Calculation**: Use OSRM duration to show estimated time
4. **Turn-by-Turn**: Enable instruction box for driver navigation
5. **Historical Routes**: Store completed routes in database

---

**Created**: February 3, 2026  
**Trafcon 360 - Road-Following Navigation System**
