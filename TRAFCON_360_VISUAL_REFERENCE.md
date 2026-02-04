# Trafcon 360 - Visual Reference Guide

## System Architecture Diagram

```
╔════════════════════════════════════════════════════════════════════════════════╗
║                          TRAFCON 360 SYSTEM OVERVIEW                          ║
╚════════════════════════════════════════════════════════════════════════════════╝

                              🚑 AMBULANCE
                                   │
                    GPS Location Update (Every 2-10 seconds)
                                   │
                    ┌──────────────────────────────────┐
                    │   Supabase PostgreSQL Database   │
                    │   ├─ ambulances table            │
                    │   │  └─ Ambulance-01 location   │
                    │   ├─ traffic_lights table        │
                    │   │  └─ Pala Gate                │
                    │   │  └─ Kidangoor Junction       │
                    │   └─ control_events table        │
                    │      └─ Event audit log          │
                    └──────────────────────────────────┘
                                   ▲
                    ┌──────────────────────────────────┐
                    │  Python FastAPI Backend          │
                    │  ╭─ ambulance_tracker.py ─╮     │
                    │  │ Every 2 seconds:       │     │
                    │  │ 1. Poll Supabase       │     │
                    │  │ 2. Calculate distance  │     │
                    │  │ 3. Check proximity     │     │
                    │  │ 4. Update state        │     │
                    │  │ 5. Publish MQTT        │     │
                    │  │ 6. Log events          │     │
                    │  ╰────────────────────────╯     │
                    │  ├─ WebSocket Server            │
                    │  ├─ REST API Endpoints          │
                    │  └─ MQTT Client                 │
                    └──────────────────────────────────┘
                         │                      │
        ┌────────────────┘                      └───────────────┐
        │                                                       │
        ▼ (WebSocket)                                  (MQTT)   ▼
    ┌─────────────────┐                      ┌──────────────────────┐
    │  Next.js React  │                      │   MQTT Broker        │
    │  Frontend       │                      │   trafcon360/control │
    │                 │                      │                      │
    │ ┌─────────────┐ │                      │ ┌────────────────┐   │
    │ │ MapView.tsx │ │                      │ │ {"command":    │   │
    │ │             │ │                      │ │  "GREEN", ...} │   │
    │ │ ✅ Features:│ │                      │ └────────────────┘   │
    │ │             │ │                      └──────────────────────┘
    │ │ • Route     │ │                              │
    │ │   polyline  │ │                              ▼
    │ │ • Ambulance │ │                      ┌──────────────────┐
    │ │   marker    │ │                      │  ESP32 Hardware  │
    │ │ • Traffic   │ │                      │  (Your Device)   │
    │ │   lights    │ │                      │                  │
    │ │ • Live      │ │                      │  ┌─────────────┐ │
    │ │   status    │ │                      │  │ LED Lights  │ │
    │ │             │ │                      │  │ Relays      │ │
    │ └─────────────┘ │                      │  │ Signal      │ │
    │                 │                      │  │ Control     │ │
    │ 🗺️ Dashboard    │                      │  └─────────────┘ │
    │ http://localhost│                      │                  │
    │ :3000           │                      └──────────────────┘
    └─────────────────┘                              🚦

═══════════════════════════════════════════════════════════════════════════════
```

## Data Flow - Real-Time Scenario

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  SCENARIO: Ambulance-01 enters Pala Gate zone (within 1km)       |
└─────────────────────────────────────────────────────────────────────────────┘

TIME: t=0
  GPS Update:  Ambulance-01 location: 9.6912°N, 76.6335°E
                        │
                        │ Transmitted to Supabase
                        ▼
  Database:    ambulances.current_latitude = 9.6912
               ambulances.current_longitude = 76.6335
               ambulances.last_update = NOW()

TIME: t=2 seconds (Backend Poll #1)
  Backend:     POLL START
               SELECT * FROM ambulances WHERE vehicle_number = 'Ambulance-01'
               ─→ Result: (9.6912, 76.6335)
               
               SELECT * FROM traffic_lights
               ─→ Results:
                  1. Pala Gate: (9.6897, 76.6331) ESP32-001
                  2. Kidangoor: (9.6644, 76.6385) ESP32-002

TIME: t=2.1 seconds
  Distance Calc: Using Haversine formula:
                 Distance to Pala Gate = 0.000 km
                 Distance to Kidangoor = 3.8 km
                 
                 Pala Gate: 0.000 km ≤ 1.0 km? ✅ YES
                 Action: Current state is NORMAL, set to GREEN

TIME: t=2.2 seconds
  Database Update:
                 UPDATE traffic_lights
                 SET current_state = 'GREEN',
                     last_update = NOW()
                 WHERE esp32_id = 'ESP32-001'

TIME: t=2.3 seconds
  MQTT Publish: Topic: trafcon360/control
                Payload: {
                  "command": "GREEN",
                  "traffic_light_id": "uuid-123",
                  "esp32_id": "ESP32-001",
                  "timestamp": "2026-02-03T10:30:45.123Z",
                  "priority": "ambulance"
                }

TIME: t=2.4 seconds
  Event Log:     INSERT INTO control_events VALUES (
                   ambulance_id: 'amb-uuid',
                   traffic_light_id: 'light-uuid',
                   command: 'GREEN',
                   distance: 0,  -- meters
                   created_at: NOW()
                 )

TIME: t=2.5 seconds
  WebSocket Broadcast to Frontend:
                 {
                   "type": "traffic_light_update",
                   "esp32_id": "ESP32-001",
                   "state": "GREEN",
                   "timestamp": "2026-02-03T10:30:45.123Z"
                 }

TIME: t=2.6 seconds
  Frontend Update:
                 • Traffic light marker color: 🔴 RED → 🟢 GREEN
                 • Proximity circle color: Gray → Green
                 • Status indicator: "Connected" ✅

TIME: t=4 seconds (Backend Poll #2)
  Frontend Poll: Fetch ambulance location:
                 GET /api/ambulances
                 ─→ Ambulance-01: (9.6912, 76.6335)
                 
                 Ambulance marker on map updated/refreshed

═══════════════════════════════════════════════════════════════════════════════

Total End-to-End Latency: ~2.6 seconds (Usually 2-4 seconds)
  - Backend polling interval: 2 seconds
  - Processing time: ~0.3 seconds
  - MQTT publish: ~0.2 seconds
  - WebSocket delivery: ~0.1 seconds
  + Frontend refresh: 2 seconds later
```

## Map Component Visualization

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        TRAFCON 360 DASHBOARD                           │
│ http://localhost:3000                                                   │
├─────────────────────────────────────────────────────────────────────────┤
│                                                  ✅ Connected           │
│  ╔═════════════════════════════════════════════════════════════════╗   │
│  ║         🗺️  EMERGENCY ROUTE TRACKING MAP                       ║   │
│  ║                                                                  ║   │
│  ║                          🏥 HOSPITAL                            ║   │
│  ║                      9.5916°N, 76.5221°E                        ║   │
│  ║                              ↑                                  ║   │
│  ║                      ╱────────┼────────╲                        ║   │
│  ║                     ╱          │         ╲                      ║   │
│  ║        (RED DASHED LINE - Emergency Route)                      ║   │
│  ║                   ╱            │          ╲                     ║   │
│  ║                  ╱             ▼           ╲                    ║   │
│  ║              ③ KIDANGOOR                    ▲                   ║   │
│  ║              9.6644°, 76.6385°             │ 3.8 km            ║   │
│  ║              🚦 [GREEN]                     │                   ║   │
│  ║              (Dashed circle, 1km radius)   │                   ║   │
│  ║                                            │                   ║   │
│  ║                                   (RED DASHED LINE)            ║   │
│  ║                                            │                   ║   │
│  ║              🚑 AMBULANCE-01 ←─────────────┘ ✅ TRACKING        ║   │
│  ║              Position: 9.6900°, 76.6340°                       ║   │
│  ║              Status: Active                                     ║   │
│  ║              Animated marker               ▲ 5.2 km            ║   │
│  ║              (Pulsing effect)              │                   ║   │
│  ║                                            │                   ║   │
│  ║                                            │ (RED DASHED LINE) ║   │
│  ║                                            │                   ║   │
  │  ║              ② PALA GATE                    ▲                   ║   │
  │  ║              9.6897°, 76.6331°             │ 3.8 km            ║   │
  │  ║              🚦 [GREEN] ✨                     │                   ║   │
│  ║              (Bright green circle, 1km radius)                 ║   │
│  ║                                            ↑                   ║   │
│  ║                                            │ (RED DASHED LINE)║   │
│  ║                                            │                   ║   │
│  ║                                            │                   ║   │
│  ║              ① PALA                    ─────┘                   ║   │
│  ║              9.7110°, 76.6750°                                 ║   │
│  ║              🚦 [NORMAL] (Gray marker)                         ║   │
│  ║              (Faint circle, 1km radius)                        ║   │
│  ║                                                                  ║   │
│  ║   MAP LEGEND:                                                    ║   │
│  ║   ─────  Red Dashed Line = Emergency Route                     ║   │
│  ║   ①②③④  Blue Numbered Circles = Route Waypoints               ║   │
│  ║   🚦     Colored Signal = Traffic Light Status                ║   │
│  ║   🚑     Animated Marker = Ambulance Position                 ║   │
│  ║   ⭕    Dashed Circle = 1km Proximity Radius                  ║   │
│  ║                                                                  ║   │
│  ╚═════════════════════════════════════════════════════════════════╝   │
│                                                                        │
│  STATUS PANEL:                                                         │
│  ├─ Ambulance-01: Active, Last update: 2 seconds ago                 │
  ├─ Pala Gate: 🟢 GREEN (Distance: 0.0 km)                 │
│  ├─ Kidangoor Junction: 🔴 NORMAL (Distance: 3.8 km)                 │
│  └─ Connection: ✅ Connected to Backend                              │
│                                                                        │
└────────────────────────────────────────────────────────────────────────┘
```

## Haversine Distance Visualization

```
┌─────────────────────────────────────────────────────────────────────────┐
│              HAVERSINE DISTANCE CALCULATION VISUALIZED                  │
└─────────────────────────────────────────────────────────────────────────┘

Scenario 1: At Same Location
────────────────────────────────────────────────────────────────────────

    Ambulance: 9.6897°N, 76.6331°E  (Pala Gate)
    Traffic Light: 9.6897°N, 76.6331°E  (Pala Gate)

         Δlat = 0°, Δlon = 0°
         
         [Ambulance] ← Distance = 0 km → [Traffic Light]
         
         ✅ ACTION: Signal turns GREEN


Scenario 2: 1km Away
────────────────────────────────────────────────────────────────────────

    Ambulance: 9.6897°N, 76.6331°E  (Pala Gate area)
    Traffic Light: 9.6897°N, 76.6341°E  (Slightly northeast)

              ┌─────────────────┐
              │ 1 km radius     │
              │    (trigger)    │
         [A]  │   [Traffic]     │ EDGE OF RANGE
              │                 │
              └─────────────────┘
         
         Distance = 1.0 km
         
         ✅ ACTION: Signal turns GREEN (at boundary)


Scenario 3: Outside Range
────────────────────────────────────────────────────────────────────────

    Ambulance: 9.6897°N, 76.6331°E  (Pala Gate)
    Traffic Light: 9.6644°N, 76.6385°E  (Kidangoor)

         [Ambulance]
         
         ┌─────────────────┐
         │ 1 km range      │
         │                 │
         └─────────────────┘
         
                         3.8 km
                            ↓
                      [Traffic Light]
         
         ❌ ACTION: Signal remains NORMAL


Real-World Coordinates & Distances
────────────────────────────────────────────────────────────────────────

    9.7110°, 76.6750° [Pala]
         │
         ↓ 5.2 km
         │
    9.6897°, 76.6331° [Pala Gate]
         │
         ↓ 3.8 km
         │
    9.6644°, 76.6385° [Kidangoor Junction]
         │
         ↓ 9.1 km
         │
    9.5916°, 76.5221° [Hospital/Kottayam]
    
    Total Route Distance: ~20 km
    Ambulance Status: Tracking from Pala to Hospital
    Signal Activation: When within 1 km of any junction
═══════════════════════════════════════════════════════════════════════════════
```

## Polling Loop Timeline

```
┌─────────────────────────────────────────────────────────────────────────┐
│              BACKEND POLLING CYCLE (Every 2 Seconds)                   │
└─────────────────────────────────────────────────────────────────────────┘

TIME: t=0s
  ┌───────────────────────────────────────────────────────────┐
  │ POLL START #1                                            │
  │ ├─ Fetch Ambulance-01 from Supabase                      │
  │ │  Result: (9.6912, 76.6335) Active                     │
  │ ├─ Fetch all Traffic Lights from Supabase               │
  │ │  Results: 2 lights returned                           │
  │ └─ Begin distance calculation loop...                    │
  │    ├─ Pala Gate: Calculate Haversine(9.6897→9.6897)    │
  │    │  Result: 0.0 km ≤ 1 km? YES ✅                    │
  │    │  Action: Update to GREEN                          │
  │    │  Updated: Supabase + MQTT + Log                   │
  │    │                                                     │
  │    └─ Kidangoor: Calculate Haversine(9.6897→9.6644)   │
  │       Result: 3.8 km ≤ 1 km? NO ❌                     │
  │       Action: Keep NORMAL (no change)                  │
  │                                                          │
  │ POLL END #1 (elapsed: ~300ms)                           │
  └───────────────────────────────────────────────────────────┘

TIME: t=2s
  ┌───────────────────────────────────────────────────────────┐
  │ POLL START #2                                            │
  │ ├─ Fetch Ambulance-01 from Supabase                      │
  │ │  Result: (9.6900, 76.6340) Active (moved 150m)        │
  │ ├─ Fetch all Traffic Lights from Supabase               │
  │ │  Results: 2 lights returned                           │
  │ └─ Begin distance calculation loop...                    │
  │    ├─ Pala Gate: Calculate Haversine                    │
  │    │  Result: 0.15 km ≤ 1 km? YES ✅ (already GREEN)  │
  │    │  Action: No change needed                          │
  │    │                                                     │
  │    └─ Kidangoor: Calculate Haversine                    │
  │       Result: 3.65 km ≤ 1 km? NO ❌                     │
  │       Action: Keep NORMAL (no change)                  │
  │                                                          │
  │ POLL END #2 (elapsed: ~300ms)                           │
  └───────────────────────────────────────────────────────────┘

TIME: t=4s
  ┌───────────────────────────────────────────────────────────┐
  │ POLL START #3                                            │
  │ ├─ Fetch Ambulance-01 from Supabase                      │
  │ │  Result: (9.6800, 76.6360) Active (left Pala Gate)   │
  │ ├─ Fetch all Traffic Lights from Supabase               │
  │ │  Results: 2 lights returned                           │
  │ └─ Begin distance calculation loop...
  │    ├─ Pala Gate: Calculate Haversine                    │
  │    │  Result: 1.5 km ≤ 1 km? NO ❌ (was GREEN)        │
  │    │  Action: Reset to NORMAL                          │
  │    │  Updated: Supabase + MQTT + Log                   │
  │    │                                                     │
  │    └─ Kidangoor: Calculate Haversine                    │
  │       Result: 2.8 km ≤ 1 km? NO ❌                     │
  │       Action: Keep NORMAL (no change)                  │
  │                                                          │
  │ POLL END #3 (elapsed: ~300ms)                           │
  └───────────────────────────────────────────────────────────┘

TIME: t=6s
  ┌───────────────────────────────────────────────────────────┐
  │ POLL START #4                                            │
  │ ├─ Fetch Ambulance-01 from Supabase                      │
  │ │  Result: (9.6644, 76.6385) Active (at Kidangoor)     │
  │ ├─ Fetch all Traffic Lights from Supabase               │
  │ │  Results: 2 lights returned                           │
  │ └─ Begin distance calculation loop...                    │
  │    ├─ Pala Gate: Calculate Haversine                    │
  │    │  Result: 3.8 km ≤ 1 km? NO ❌ (remains NORMAL)   │
  │    │  Action: No change                                │
  │    │                                                     │
  │    └─ Kidangoor: Calculate Haversine                    │
  │       Result: 0.0 km ≤ 1 km? YES ✅ (now activate)    │
  │       Action: Update to GREEN                          │
  │       Updated: Supabase + MQTT + Log                   │
  │                                                          │
  │ POLL END #4 (elapsed: ~300ms)                           │
  └───────────────────────────────────────────────────────────┘

═══════════════════════════════════════════════════════════════════════════════
Pattern:
  • Every 2 seconds: One complete poll cycle
  • ~0.3 seconds: Processing time per poll
  • ~1.7 seconds: Idle waiting
  • Total utilization: ~15% CPU

Refresh Cycle Summary:
  t=0s:  Pala Gate: OFF→ON (RED→GREEN)
  t=2s:  No changes
  t=4s:  Pala Gate: ON→OFF (GREEN→RED)
  t=6s:  Kidangoor: OFF→ON (RED→GREEN)
  ...continues...
```

## MQTT Message Protocol

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    MQTT MESSAGE STRUCTURE                              │
│                                                                         │
│  Topic: trafcon360/control                                            │
│  Broker: broker.hivemq.com:1883 (or your MQTT broker)                 │
└─────────────────────────────────────────────────────────────────────────┘

GREEN Command (Ambulance Approaching)
─────────────────────────────────────

  {
    "command": "GREEN",
    "traffic_light_id": "550e8400-e29b-41d4-a716-446655440000",
    "esp32_id": "ESP32-001",
    "timestamp": "2026-02-03T10:30:45.123Z",
    "priority": "ambulance"
  }

  Expected ESP32 Action:
  ├─ Receive command
  ├─ Parse JSON
  ├─ Set traffic light to GREEN
  └─ Log event with timestamp


NORMAL Command (Ambulance Leaving)
──────────────────────────────────

  {
    "command": "NORMAL",
    "traffic_light_id": "550e8400-e29b-41d4-a716-446655440000",
    "esp32_id": "ESP32-001",
    "timestamp": "2026-02-03T10:32:47.456Z",
    "priority": "normal"
  }

  Expected ESP32 Action:
  ├─ Receive command
  ├─ Parse JSON
  ├─ Set traffic light to NORMAL (resume regular cycle)
  └─ Log event with timestamp


ESP32 Implementation Example (Arduino Code)
────────────────────────────────────────────

  void onMQTTMessage(char* topic, byte* payload, unsigned int length) {
    // Parse JSON from payload
    StaticJsonDocument<200> doc;
    deserializeJson(doc, payload, length);
    
    String command = doc["command"];
    String esp32_id = doc["esp32_id"];
    
    if (command == "GREEN") {
      digitalWrite(GREEN_LED_PIN, HIGH);    // Turn on green
      digitalWrite(RED_LED_PIN, LOW);       // Turn off red
      Serial.println("🟢 GREEN signal activated");
    } 
    else if (command == "NORMAL") {
      digitalWrite(GREEN_LED_PIN, LOW);     // Turn off green
      digitalWrite(RED_LED_PIN, HIGH);      // Turn on red
      Serial.println("🔴 NORMAL signal resumed");
    }
  }


MQTT Subscribe Configuration for ESP32
──────────────────────────────────────

  mqtt_client.subscribe("trafcon360/control", 1);
  // QoS Level 1: At least once delivery


Message Flow Timing
──────────────────

  Backend        MQTT Broker        ESP32
    │                 │              │
    ├─ Publish ─────→ │              │
    │  {"command":    │              │
    │   "GREEN"}      │              │
    │                 ├─ Deliver ──→ │
    │                 │              ├─ Parse
    │                 │              ├─ Control LED
    │                 │              ├─ Log Event
    │                 │              │
    │                 │ ← ACK ───────┤
    │ ← Confirmation ─┤              │
    │                 │              │

  Total Latency: 100-500ms (depends on network & broker)

═══════════════════════════════════════════════════════════════════════════════
```

## Frontend Component Structure

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        MapView Component Tree                           │
│                    components/map/MapView.tsx                          │
└─────────────────────────────────────────────────────────────────────────┘

MapView (Main Component)
├── State Management
│   ├─ ambulances: Ambulance[]        (Real-time positions)
│   ├─ wsConnected: boolean            (WebSocket status)
│   └─ mapRef: L.Map                   (Leaflet map reference)
│
├── Effects
│   ├─ fetchAmbulances() - Every 2 seconds
│   │  └─ GET /api/ambulances
│   │     └─ Updates ambulance markers on map
│   │
│   └─ WebSocket Effect
│      ├─ Connect to ws://localhost/ws
│      ├─ Listen for traffic_light_update
│      └─ Update traffic light markers
│
├── Rendering
│   ├─ MapContainer (Leaflet base)
│   │  ├─ TileLayer (OpenStreetMap background)
│   │  │
│   │  ├─ Polyline (Route)
│   │  │  ├─ Start: Pala (9.7110, 76.6750)
│   │  │  ├─ via: Pala Gate (9.6897, 76.6331)
│   │  │  ├─ via: Kidangoor (9.6644, 76.6385)
│   │  │  └─ End: Hospital (9.5916, 76.5221)
│   │  │     Style: Dashed red line (#DC2626)
│   │  │
│   │  ├─ Route Waypoints
│   │  │  ├─ Marker #1: Pala
│   │  │  ├─ Marker #2: Pala Gate
│   │  │  ├─ Marker #3: Kidangoor
│   │  │  └─ Marker #4: Hospital
│   │  │
│   │  ├─ Traffic Light Markers (mapped)
│   │  │  ├─ Marker: Color based on current_state
│   │  │  │  ├─ GREEN → 🟢 (green icon)
│   │  │  │  ├─ RED → 🔴 (red icon)
│   │  │  │  ├─ YELLOW → 🟡 (yellow icon)
│   │  │  │  └─ NORMAL → ⚪ (gray icon)
│   │  │  │
│   │  │  ├─ Circle: Proximity radius (1km)
│   │  │  │  └─ Dashed circle, semi-transparent
│   │  │  │
│   │  │  └─ Popup: Name, Status, ESP32 ID
│   │  │
│   │  └─ Ambulance Markers (mapped)
│   │     ├─ Marker: 🚑 (animated pulsing)
│   │     ├─ Position: Updated every 2 seconds
│   │     └─ Popup: Vehicle number, Status, Coordinates
│   │
│   └─ Status Indicator (top-right)
│      ├─ Dot: Green (connected) / Red (disconnected)
│      └─ Text: "Connected" / "Disconnected"
│
└─ Styles
   └─ @keyframes pulse (animated ambulance)

═══════════════════════════════════════════════════════════════════════════════

Data Flow Within Component:
  ┌──────────────────┐
  │  useEffect #1    │──→ setInterval every 2s
  │  (fetchAmbulances)   └──→ /api/ambulances
  └──────────────────┘       └──→ setAmbulances([...])
                                 └──→ Re-render ambulance markers

  ┌──────────────────┐
  │  useEffect #2    │──→ new WebSocket()
  │  (WebSocket)     │   └──→ onmessage: traffic_light_update
  └──────────────────┘       └──→ Map re-renders traffic lights

  Props from Parent:
  └──→ trafficLights: TrafficLight[]
      ├─ id, name, latitude, longitude
      ├─ current_state, esp32_id
      └─ proximity_radius
```

## Troubleshooting Decision Tree

```
┌────────────────────────────────────────────────────────────────────────┐
│                   TROUBLESHOOTING DECISION TREE                        │
└────────────────────────────────────────────────────────────────────────┘

START HERE: System Not Working?
│
├─→ No ambulance marker on map?
│   │
│   ├─→ Check Supabase ambulances table
│   │   ├─→ Has "Ambulance-01"?
│   │   │   ├─ YES: Has coordinates?
│   │   │   │   ├─ YES: Frontend fetched? (Check console)
│   │   │   │   │   └─ Issue: /api/ambulances endpoint
│   │   │   │   └─ NO: Add coordinates to Supabase
│   │   │   └─ NO: Create Ambulance-01 record
│   │
│   └─→ Backend running?
│       ├─ YES: Check logs for "📍 Ambulance-01 location"
│       └─ NO: Start backend (python main.py)
│
│
├─→ Traffic lights showing but not changing color?
│   │
│   ├─→ Is ambulance within 1km of junction?
│   │   ├─ YES: Check backend logs for distance
│   │   │   ├─ "📏 Distance: 0.xxx km" (≤ 1km)?
│   │   │   │   ├─ YES: Check for "✅ Updated to GREEN"
│   │   │   │   │   ├─ YES: Check database directly
│   │   │   │   │   │   SELECT current_state FROM traffic_lights
│   │   │   │   │   │   └─ Is it GREEN?
│   │   │   │   │   │       ├─ YES: Frontend not refreshing
│   │   │   │   │   │       │   └─ Hard refresh map (F5)
│   │   │   │   │   │       └─ NO: Backend not updating
│   │   │   │   │   │           └─ Check Supabase permissions
│   │   │   │   │   └─ NO: Ambulance outside range
│   │   │   │   │       └─ Move closer in Supabase
│   │   │   │   └─ NO: Distance calculating wrong
│   │   │   │       └─ Check coordinates format
│   │   │   └─ NO: Move ambulance within 1km
│
│
├─→ "Disconnected" status on map?
│   │
│   ├─→ Backend running?
│   │   ├─ YES: Check WebSocket logs
│   │   │   └─ Look for "🔗 WebSocket connected"
│   │   └─ NO: Start backend
│   │
│   └─→ CORS or network issue?
│       └─ Check browser console for errors
│
│
├─→ MQTT not publishing?
│   │
│   ├─→ Check .env file
│   │   ├─ MQTT_BROKER set? ├─ MQTT_PORT set?
│   │   └─ YES: Broker reachable?
│   │       └─ telnet MQTT_BROKER MQTT_PORT
│   │           ├─ Connected: Connection OK
│   │           └─ Timeout: Broker unreachable
│   │
│   └─→ Verify with MQTT Explorer
│       └─ Subscribe to trafcon360/control
│           ├─ Messages appearing?
│           │   ├─ YES: ESP32 not listening
│           │   └─ NO: Backend not publishing
│           │       └─ Check logs for "📤 Published"
│
│
└─→ Database not updating?
    │
    ├─→ Check Supabase permissions
    │   └─ RLS policies might be blocking writes
    │
    └─→ Verify credentials in .env
        ├─ SUPABASE_URL correct?
        ├─ SUPABASE_KEY correct?
        └─ Key has write permissions?

═══════════════════════════════════════════════════════════════════════════════
```

---

**Trafcon 360 - Smart Traffic Control System** ✅ Complete Implementation
