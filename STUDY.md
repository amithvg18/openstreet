# Emergency Traffic Control System - Complete Study Guide

## 📋 Table of Contents
1. [System Overview](#system-overview)
2. [Architecture](#architecture)
3. [Technology Stack](#technology-stack)
4. [System Components](#system-components)
5. [Data Flow](#data-flow)
6. [Authentication System](#authentication-system)
7. [Frontend Application](#frontend-application)
8. [Backend Services](#backend-services)
9. [WebSocket Communication](#websocket-communication)
10. [Database Structure](#database-structure)
11. [How It All Works Together](#how-it-all-works-together)
12. [Use Cases](#use-cases)

---

## 🎯 System Overview

### What is ETCS?
The **Emergency Traffic Control System (ETCS)** is a real-time traffic management system designed to prioritize emergency vehicles (ambulances) by automatically controlling traffic lights along their route.

### Main Purpose
- **Track ambulances** in real-time using GPS coordinates
- **Monitor traffic lights** connected via ESP32 microcontrollers
- **Detect proximity** when ambulances are within 1km of traffic lights
- **Automatically trigger** traffic light changes to green for emergency vehicles
- **Provide dashboard** for operators to monitor and manually control the system

### Key Features
- 🚑 Real-time ambulance tracking with GPS
- 🚦 Remote traffic light control via ESP32 devices
- 📡 WebSocket-based real-time communication
- 🗺️ Interactive map visualization
- 🚨 Automatic proximity alerts (1km radius)
- 📊 Live statistics and activity monitoring
- 🔐 Secure authentication system
- 👥 Role-based access (Admin/Operator)

---

## 🏗️ Architecture

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                             │
├─────────────────────────────────────────────────────────────────┤
│  Browser (http://localhost:3000)                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Next.js Frontend Application                             │  │
│  │  - Login Page (Authentication)                            │  │
│  │  - Dashboard (Main Control Center)                        │  │
│  │  - Map View (Real-time Tracking)                          │  │
│  │  - Activity Feed & Statistics                             │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                           ↕ HTTP/HTTPS
                           ↕ WebSocket (ws://)
┌─────────────────────────────────────────────────────────────────┐
│                      APPLICATION LAYER                           │
├─────────────────────────────────────────────────────────────────┤
│  Node.js Server (server.js) - Port 3000                         │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Next.js Server (Frontend Rendering)                      │  │
│  │  WebSocket Server (Real-time Communication)               │  │
│  │  API Routes:                                               │  │
│  │    - /api/ambulances                                       │  │
│  │    - /api/traffic-lights                                   │  │
│  │    - /api/traffic-lights/override                          │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                   │
│  FastAPI Backend (Optional) - Port 3001                         │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Python WebSocket Server                                   │  │
│  │  REST API Endpoints                                        │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                           ↕ Database Queries
┌─────────────────────────────────────────────────────────────────┐
│                         DATA LAYER                               │
├─────────────────────────────────────────────────────────────────┤
│  Supabase PostgreSQL Database                                    │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Tables:                                                   │  │
│  │    - ambulances (GPS tracking data)                        │  │
│  │    - traffic_lights (location & state)                     │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                           ↕ WiFi/Serial
┌─────────────────────────────────────────────────────────────────┐
│                         HARDWARE LAYER                           │
├─────────────────────────────────────────────────────────────────┤
│  ESP32 Microcontrollers (Traffic Lights)                        │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  - Connect via WebSocket (?type=esp32&esp32_id=XXX)       │  │
│  │  - Receive commands (EMERGENCY/NORMAL)                     │  │
│  │  - Send status updates                                     │  │
│  │  - Control physical traffic lights                         │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

### Architecture Layers

#### 1. **Client Layer** (Browser)
- Users interact with web interface
- Real-time updates via WebSocket
- Responsive dashboard UI

#### 2. **Application Layer** (Servers)
- **Node.js**: Handles frontend + WebSocket + API
- **FastAPI**: Alternative Python backend (optional)
- Processes data and coordinates communication

#### 3. **Data Layer** (Database)
- Stores ambulance locations
- Stores traffic light configurations
- Provides persistent storage

#### 4. **Hardware Layer** (ESP32)
- Physical traffic light controllers
- Connect via WebSocket
- Execute commands in real-time

---

## 🔧 Technology Stack

### Frontend
- **Framework**: Next.js 14 (React-based)
- **Language**: TypeScript
- **UI Library**: shadcn/ui (Radix UI + Tailwind CSS)
- **Map**: Leaflet with React-Leaflet
- **Real-time**: WebSocket API
- **State Management**: React Hooks (useState, useEffect)

### Backend (Node.js)
- **Runtime**: Node.js
- **Server**: Custom HTTP server with Next.js
- **WebSocket**: ws library
- **API**: Next.js API Routes

### Backend (FastAPI - Alternative)
- **Language**: Python 3.10+
- **Framework**: FastAPI
- **WebSocket**: FastAPI WebSocket support
- **Server**: Uvicorn ASGI server

### Database
- **Service**: Supabase (PostgreSQL)
- **Client**: @supabase/supabase-js
- **Features**: Real-time subscriptions, REST API

### Hardware
- **Microcontroller**: ESP32
- **Connectivity**: WiFi
- **Protocol**: WebSocket

---

## 🧩 System Components

### 1. **Login Page** (`app/login/page.tsx`)
**Purpose**: Authenticate users before accessing the system

**Features**:
- Username/password authentication
- Role-based credentials (Admin/Operator)
- Demo accounts for testing
- Error handling and validation
- Dark themed UI matching emergency aesthetic

**Demo Credentials**:
```
Admin:    username: admin     password: admin123
Operator: username: operator  password: operator123
```

**How It Works**:
1. User enters credentials
2. Client-side validation
3. Credentials checked (currently hardcoded)
4. On success: stores auth token in localStorage
5. Redirects to dashboard

### 2. **Authentication System** (`lib/auth.ts`)
**Purpose**: Protect routes and manage user sessions

**Functions**:
```typescript
getAuthUser()      // Returns current logged-in user
isAuthenticated()  // Check if user is authenticated
logout()          // Clear session and redirect to login
requireAuth()     // Protect specific functions
```

**Storage**: LocalStorage (client-side)
**Format**: JSON object with username, role, loginTime

### 3. **Auth Provider** (`components/auth/AuthProvider.tsx`)
**Purpose**: Wrapper component that protects all routes

**How It Works**:
1. Wraps entire application in layout.tsx
2. Checks authentication on every route change
3. If not authenticated: redirect to /login
4. If authenticated: allow access
5. Shows loading state during check

### 4. **Dashboard** (`app/page.tsx`)
**Purpose**: Main control center for monitoring and managing the system

**Sections**:

#### A. Header
- System title and description
- WebSocket connection status
- User menu (avatar, username, role)
- Test alert button

#### B. Statistics Panel (`components/dashboard/StatisticsPanel.tsx`)
Shows real-time metrics:
- Active ambulances count
- Connected ESP32 devices
- Traffic lights controlled
- Last update timestamp
- Total updates received

#### C. Emergency Alerts Banner
- Appears when ambulance within 1km of traffic light
- Shows vehicle number
- Lists nearby lights with distances
- Color-coded (red) for urgency
- Auto-dismisses after 60 seconds

#### D. Map View (`components/map/MapView.tsx`)
Interactive map showing:
- 🚑 Ambulance markers (real-time positions)
- 🚦 Traffic light markers (color-coded by state)
- Proximity circles (1km radius)
- Route polylines
- Clickable popups with details

**Map Features**:
- Auto-centering on emergency vehicles
- Zoom controls
- Real-time position updates
- Distance calculations

#### E. Traffic Light Display
Grid view of all traffic lights:
- Visual traffic light UI with colored circles
- Current state (RED/YELLOW/GREEN)
- Emergency mode indicator
- Distance to nearby ambulance
- ESP32 connection status

#### F. Activity Feed (`components/dashboard/ActivityFeed.tsx`)
Real-time event log showing:
- 🚑 Ambulance location updates
- 🚦 Traffic light state changes
- 🚨 Emergency proximity alerts
- ✅ ESP32 device connections
- ❌ Device disconnections

**Features**:
- Scrollable list (last 50 events)
- Timestamps (relative: "5s ago")
- Color-coded by severity
- Auto-updates

#### G. Side Panels
**Ambulances Panel**:
- List of all registered ambulances
- Vehicle number
- Current GPS coordinates
- Status badge (emergency/active)
- Last update time

**Traffic Light Control Panel**:
- List of all traffic lights
- ESP32 ID and location
- Current state
- Manual override buttons:
  - EMERGENCY (green button)
  - NORMAL (red button)

### 5. **User Menu** (`components/dashboard/UserMenu.tsx`)
**Purpose**: Display user info and logout option

**Features**:
- Avatar with user initials
- Username display
- Role badge (Admin/Operator)
- Dropdown menu with:
  - Profile option
  - Sign out button

### 6. **WebSocket Manager** (`server.js`)
**Purpose**: Handle real-time bidirectional communication

**Connection Types**:

#### A. ESP32 Connections
```javascript
ws://localhost:3000/ws?type=esp32&esp32_id=ESP32_ID
```
- Each traffic light connects with unique ID
- Receives commands from server
- Sends status updates
- Stored in `esp32Connections` Map

#### B. Client Connections
```javascript
ws://localhost:3000/ws?type=client
```
- Dashboard connects as client
- Receives broadcasts
- No messages sent (receive only)
- Stored in `clientConnections` Set

**Message Flow**:
```
ESP32 → Server → Broadcast → All Clients (Dashboard)
Server → Specific ESP32 (targeted commands)
```

**Global Functions**:
```javascript
sendCommandToESP32(esp32Id, command)  // Send to specific ESP32
isESP32Connected(esp32Id)             // Check connection
broadcastToClients(message)           // Broadcast to all clients
```

### 7. **API Routes**

#### `/api/ambulances` (GET)
**Purpose**: Fetch all ambulances from database

**Response**:
```json
{
  "ambulances": [
    {
      "id": "uuid",
      "vehicle_number": "AMB-001",
      "current_latitude": 34.0522,
      "current_longitude": -118.2437,
      "status": "emergency",
      "last_update": "2026-01-29T10:30:00Z"
    }
  ]
}
```

#### `/api/traffic-lights` (GET)
**Purpose**: Fetch all traffic lights from database

**Response**:
```json
{
  "traffic_lights": [
    {
      "id": "uuid",
      "name": "Main St & 1st Ave",
      "latitude": 34.0522,
      "longitude": -118.2437,
      "current_state": "RED",
      "esp32_id": "ESP32-TL-001",
      "proximity_radius": 1000
    }
  ]
}
```

#### `/api/traffic-lights/override` (POST)
**Purpose**: Manually change traffic light state

**Request**:
```json
{
  "traffic_light_id": "uuid",
  "command": "EMERGENCY"
}
```

**Process**:
1. Validates light exists
2. Calls `sendCommandToESP32(esp32_id, {command: "EMERGENCY"})`
3. Updates database
4. Broadcasts to all clients
5. Returns success/failure

### 8. **Database Schema** (`database/init.sql`)

#### `ambulances` Table
```sql
CREATE TABLE ambulances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_number VARCHAR(50) UNIQUE NOT NULL,
  current_latitude DECIMAL(10, 8),
  current_longitude DECIMAL(11, 8),
  status VARCHAR(20) DEFAULT 'active',
  last_update TIMESTAMP DEFAULT NOW()
);
```

**Fields**:
- `id`: Unique identifier
- `vehicle_number`: Vehicle registration (AMB-001)
- `current_latitude`: GPS latitude (-90 to 90)
- `current_longitude`: GPS longitude (-180 to 180)
- `status`: active, emergency, offline
- `last_update`: Timestamp of last GPS update

#### `traffic_lights` Table
```sql
CREATE TABLE traffic_lights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  current_state VARCHAR(20) DEFAULT 'RED',
  esp32_id VARCHAR(50) UNIQUE NOT NULL,
  proximity_radius INTEGER DEFAULT 1000
);
```

**Fields**:
- `id`: Unique identifier
- `name`: Human-readable location (Main St & 1st Ave)
- `latitude`: GPS latitude of traffic light
- `longitude`: GPS longitude
- `current_state`: RED, YELLOW, GREEN, EMERGENCY
- `esp32_id`: Unique ESP32 controller ID
- `proximity_radius`: Detection distance in meters (default 1000m = 1km)

---

## 🔄 Data Flow

### Scenario 1: Ambulance Location Update

```
1. Ambulance GPS → Mobile App/ESP32
   - Captures current GPS coordinates
   
2. Mobile App → Backend API
   - POST /api/ambulance/update
   - Sends: { ambulance_id, latitude, longitude }
   
3. Backend → Database
   - UPDATE ambulances SET current_latitude=?, current_longitude=?, last_update=NOW()
   
4. Backend → WebSocket Broadcast
   - broadcastToClients({ type: 'ambulance_update', data: {...} })
   
5. All Connected Clients → Update UI
   - Dashboard map updates marker position
   - Activity feed adds new event
   - Statistics panel updates
```

### Scenario 2: Proximity Detection & Alert

```
1. Dashboard (Every 2 seconds)
   - checkAmbulanceProximity() function runs
   
2. For Each Ambulance:
   - Calculate distance to all traffic lights
   - Use Haversine formula: distance = f(lat1, lon1, lat2, lon2)
   
3. If Distance < 1000m (1km):
   - Generate emergency alert
   - Add to emergencyAlerts state
   - Show toast notification
   - Add to activity feed
   
4. Highlight on Map:
   - Traffic light marker turns green
   - Shows ambulance distance
   - Displays "EMERGENCY" badge
```

### Scenario 3: Manual Traffic Light Override

```
1. Operator Clicks "EMERGENCY" Button
   - Traffic light card in dashboard
   
2. Dashboard → API Call
   - POST /api/traffic-lights/override
   - Body: { traffic_light_id: "uuid", command: "EMERGENCY" }
   
3. API Route Handler:
   - Fetch traffic light from database
   - Get esp32_id
   
4. Send WebSocket Command:
   - global.sendCommandToESP32(esp32_id, { command: "EMERGENCY" })
   
5. ESP32 Receives Command:
   - WebSocket message: { command: "EMERGENCY" }
   - Changes physical traffic light to GREEN
   - Sends confirmation back
   
6. Broadcast to Clients:
   - broadcastToClients({ type: 'traffic_light_update', esp32_id, command })
   - All dashboards update in real-time
   
7. Update Database:
   - UPDATE traffic_lights SET current_state='EMERGENCY'
```

### Scenario 4: ESP32 Connection

```
1. ESP32 Powers On
   - Connects to WiFi
   - Gets server IP and port from config
   
2. WebSocket Connection:
   - ws://server:3000/ws?type=esp32&esp32_id=ESP32-TL-001
   
3. Server Receives Connection:
   - Identifies as ESP32 by query params
   - Stores in esp32Connections Map
   - Sends confirmation: { type: 'connected', esp32_id }
   
4. Broadcast to Clients:
   - broadcastToClients({ type: 'esp32_connected', esp32_id })
   - Dashboard shows device as "Online"
   - Activity feed logs connection
   
5. ESP32 Sends Periodic Status:
   - Every 30s: { type: 'status', state: 'RED', voltage: 5.0 }
   - Server broadcasts to clients
```

---

## 🔐 Authentication System

### Login Flow

```
1. User Navigates to http://localhost:3000
   ↓
2. AuthProvider Checks Authentication
   - Reads localStorage.getItem('auth')
   - If null → redirect to /login
   ↓
3. User Sees Login Page
   - Enters username and password
   - Clicks "Sign In"
   ↓
4. Form Submission
   - e.preventDefault()
   - Validates credentials (hardcoded check)
   ↓
5. If Valid:
   - localStorage.setItem('auth', JSON.stringify({
       username: 'admin',
       role: 'admin',
       loginTime: '2026-01-29T10:00:00Z'
     }))
   - router.push('/') → redirect to dashboard
   ↓
6. Dashboard Loads
   - AuthProvider allows access
   - UserMenu displays user info
```

### Route Protection

```typescript
// In AuthProvider.tsx
useEffect(() => {
  if (pathname === '/login') return; // Allow login page
  
  if (!isAuthenticated()) {
    router.push('/login'); // Protect all other routes
  }
}, [pathname]);
```

### Logout Flow

```
1. User Clicks Avatar → "Sign Out"
   ↓
2. logout() Function Called
   - localStorage.removeItem('auth')
   - window.location.href = '/login'
   ↓
3. Redirect to Login Page
   - Session cleared
   - Must re-authenticate
```

---

## 🖥️ Frontend Application

### Component Hierarchy

```
app/layout.tsx (Root Layout)
  └─ AuthProvider (Route Protection)
      └─ app/page.tsx (Dashboard) OR app/login/page.tsx (Login)
          ├─ Header
          │   ├─ WebSocketStatus
          │   └─ UserMenu
          ├─ StatisticsPanel
          ├─ Emergency Alerts Banner
          ├─ Main Grid
          │   ├─ Map Section
          │   │   └─ MapView
          │   │       ├─ Ambulance Markers
          │   │       └─ Traffic Light Markers
          │   ├─ Traffic Light Display
          │   │   └─ TrafficLightUI (multiple)
          │   └─ Sidebar
          │       ├─ ActivityFeed
          │       ├─ Ambulances List
          │       └─ Traffic Lights Control
          └─ Toaster (Notifications)
```

### State Management

**Main Dashboard State** (`app/page.tsx`):
```typescript
const [ambulances, setAmbulances] = useState<Ambulance[]>([])
const [trafficLights, setTrafficLights] = useState<TrafficLight[]>([])
const [connectedESP32s, setConnectedESP32s] = useState<string[]>([])
const [ws, setWs] = useState<WebSocket | null>(null)
const [wsConnected, setWsConnected] = useState(false)
const [activities, setActivities] = useState<Activity[]>([])
const [emergencyAlerts, setEmergencyAlerts] = useState<Alert[]>([])
const [realTimeStats, setRealTimeStats] = useState({ ... })
```

### Effects & Intervals

```typescript
// WebSocket connection (on mount)
useEffect(() => {
  const ws = new WebSocket('ws://localhost:3000/ws?type=client')
  ws.onopen = () => setWsConnected(true)
  ws.onmessage = handleMessage
  return () => ws.close()
}, [])

// Fetch ambulances every 3 seconds
useEffect(() => {
  const interval = setInterval(fetchAmbulances, 3000)
  return () => clearInterval(interval)
}, [])

// Proximity check every 2 seconds
useEffect(() => {
  const interval = setInterval(checkAmbulanceProximity, 2000)
  return () => clearInterval(interval)
}, [ambulances, trafficLights])
```

### Proximity Detection Algorithm

```typescript
function calculateDistance(coord1, coord2) {
  // Haversine formula
  const R = 6371e3; // Earth radius in meters
  const φ1 = coord1.latitude * Math.PI/180;
  const φ2 = coord2.latitude * Math.PI/180;
  const Δφ = (coord2.latitude - coord1.latitude) * Math.PI/180;
  const Δλ = (coord2.longitude - coord1.longitude) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // Distance in meters
}

function checkAmbulanceProximity() {
  ambulances.forEach(ambulance => {
    const nearbyLights = trafficLights.filter(light => {
      const distance = calculateDistance(
        { latitude: ambulance.lat, longitude: ambulance.lng },
        { latitude: light.lat, longitude: light.lng }
      )
      return distance <= 1000 // 1km threshold
    })
    
    if (nearbyLights.length > 0) {
      // Generate alert
      createAlert(ambulance, nearbyLights)
    }
  })
}
```

---

## ⚙️ Backend Services

### Node.js Server (`server.js`)

**Main Functions**:

1. **Next.js Server**: Renders React pages
2. **WebSocket Server**: Real-time communication
3. **API Router**: Handles Next.js API routes

**Key Code Sections**:

```javascript
// WebSocket handling
wss.on('connection', (ws, request) => {
  const url = new URL(request.url, `http://${request.headers.host}`)
  const clientType = url.searchParams.get('type')
  const esp32Id = url.searchParams.get('esp32_id')

  if (clientType === 'esp32' && esp32Id) {
    esp32Connections.set(esp32Id, ws)
    // Handle ESP32 messages
  } else if (clientType === 'client') {
    clientConnections.add(ws)
    // Handle client messages
  }
})

// Global functions for API routes
global.sendCommandToESP32 = (esp32Id, command) => {
  const ws = esp32Connections.get(esp32Id)
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(command))
    broadcastToClients({ type: 'traffic_light_update', ... })
    return true
  }
  return false
}
```

### FastAPI Backend (`backend/main.py`) - Alternative

**Equivalent Python Implementation**:

```python
from fastapi import FastAPI, WebSocket
import asyncio

app = FastAPI()

esp32_connections: Dict[str, WebSocket] = {}
client_connections: Set[WebSocket] = set()

@app.websocket('/ws')
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    client_type = websocket.query_params.get('type')
    esp32_id = websocket.query_params.get('esp32_id')
    
    if client_type == 'esp32' and esp32_id:
        esp32_connections[esp32_id] = websocket
        # Handle ESP32 communication
    elif client_type == 'client':
        client_connections.add(websocket)
        # Handle client communication

@app.post('/send-command')
async def send_command(esp32_id: str, command: dict):
    ws = esp32_connections.get(esp32_id)
    if ws:
        await ws.send_json(command)
        await broadcast_to_clients({...})
        return {'success': True}
    return {'success': False}
```

---

## 📡 WebSocket Communication

### Message Types

#### From ESP32 to Server:
```json
{
  "type": "status",
  "state": "RED",
  "voltage": 5.0,
  "uptime": 3600
}

{
  "type": "state_change",
  "state": "GREEN",
  "reason": "manual_override"
}
```

#### From Server to ESP32:
```json
{
  "command": "EMERGENCY"
}

{
  "command": "NORMAL"
}

{
  "type": "ping"
}
```

#### From Server to Clients (Broadcast):
```json
{
  "type": "esp32_status",
  "esp32_id": "ESP32-TL-001",
  "data": { ... }
}

{
  "type": "traffic_light_update",
  "esp32_id": "ESP32-TL-001",
  "command": "EMERGENCY",
  "timestamp": "2026-01-29T10:30:00Z"
}

{
  "type": "ambulance_location",
  "ambulance_id": "uuid",
  "latitude": 34.0522,
  "longitude": -118.2437
}

{
  "type": "esp32_connected",
  "esp32_id": "ESP32-TL-001"
}

{
  "type": "esp32_disconnected",
  "esp32_id": "ESP32-TL-001"
}
```

### Connection Management

**Server-side**:
```javascript
// Store connections
const esp32Connections = new Map() // esp32_id → WebSocket
const clientConnections = new Set() // Set of WebSocket

// Broadcast to all clients
function broadcastToClients(message) {
  const messageStr = JSON.stringify(message)
  clientConnections.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(messageStr)
    }
  })
}

// Send to specific ESP32
function sendToESP32(esp32Id, command) {
  const ws = esp32Connections.get(esp32Id)
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(command))
  }
}
```

**Client-side** (Dashboard):
```javascript
const ws = new WebSocket('ws://localhost:3000/ws?type=client')

ws.onopen = () => {
  console.log('Connected to server')
  setWsConnected(true)
}

ws.onmessage = (event) => {
  const data = JSON.parse(event.data)
  
  if (data.type === 'traffic_light_update') {
    // Update UI
  } else if (data.type === 'esp32_status') {
    // Log activity
  }
}

ws.onclose = () => {
  console.log('Disconnected from server')
  setWsConnected(false)
}
```

---

## 💾 Database Structure

### Supabase Setup

**Connection** (`lib/supabase-client.ts`):
```typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseKey)
```

### Database Operations

**Fetch Ambulances**:
```typescript
const { data, error } = await supabase
  .from('ambulances')
  .select('*')
  .order('last_update', { ascending: false })
```

**Update Ambulance Location**:
```typescript
const { error } = await supabase
  .from('ambulances')
  .update({
    current_latitude: lat,
    current_longitude: lng,
    last_update: new Date().toISOString()
  })
  .eq('id', ambulanceId)
```

**Fetch Traffic Lights**:
```typescript
const { data, error } = await supabase
  .from('traffic_lights')
  .select('*')
```

**Update Traffic Light State**:
```typescript
const { error } = await supabase
  .from('traffic_lights')
  .update({ current_state: 'EMERGENCY' })
  .eq('id', lightId)
```

---

## 🔄 How It All Works Together

### Complete Workflow Example

**Scenario: Ambulance Approaching Intersection**

```
TIME: T+0 seconds
─────────────────────────────────────────────────────────────
1. Ambulance GPS updates position
   - Mobile app/GPS device captures coordinates
   - Sends to backend: { lat: 34.0522, lng: -118.2437 }

2. Backend receives update
   - POST /api/ambulance/database-update
   - Updates database: ambulances table
   - Broadcasts via WebSocket to all clients

3. Dashboard receives WebSocket message
   - Updates map marker position
   - Logs in activity feed: "🚑 Ambulance AMB-001 location update"
   - Updates statistics: lastUpdate timestamp

TIME: T+2 seconds
─────────────────────────────────────────────────────────────
4. Proximity check runs (automatic, every 2s)
   - checkAmbulanceProximity() function
   - Calculates distance to all traffic lights
   - Haversine formula: distance = 850 meters
   - 850m < 1000m threshold → ALERT!

5. Emergency alert generated
   - Creates alert object with vehicle number and nearby lights
   - Adds to emergencyAlerts state array
   - Shows red banner on dashboard
   - Toast notification: "🚨 EMERGENCY ALERT"
   - Activity feed: "Emergency: AMB-001 within 1km"

6. Map visualization updates
   - Traffic light marker turns GREEN
   - Shows distance: "850m"
   - Displays ambulance badge on light
   - Proximity circle shown

TIME: T+5 seconds (optional manual override)
─────────────────────────────────────────────────────────────
7. Operator clicks "EMERGENCY" button
   - Or system auto-triggers (if implemented)
   - POST /api/traffic-lights/override
   - Body: { traffic_light_id, command: "EMERGENCY" }

8. API route handler processes
   - Fetches light details from database
   - Gets esp32_id: "ESP32-TL-001"
   - Calls sendCommandToESP32(esp32_id, {command: "EMERGENCY"})

9. WebSocket sends to ESP32
   - Finds ESP32 connection in Map
   - ws.send(JSON.stringify({ command: "EMERGENCY" }))

10. ESP32 receives and executes
    - Parses JSON command
    - Changes traffic light to GREEN
    - Sends confirmation back
    - Physical light changes color

11. Server broadcasts update
    - broadcastToClients({
        type: 'traffic_light_update',
        esp32_id: 'ESP32-TL-001',
        command: 'EMERGENCY'
      })

12. All dashboards update
    - Traffic light card shows "GREEN"
    - Activity feed: "🚦 Traffic light changed to EMERGENCY"
    - Statistics update

13. Database persists change
    - UPDATE traffic_lights SET current_state='EMERGENCY'

TIME: T+30 seconds
─────────────────────────────────────────────────────────────
14. Ambulance passes intersection
    - GPS updates to further position
    - Distance now: 1200m > 1000m threshold

15. Alert auto-dismisses
    - Removed from emergencyAlerts array
    - Red banner disappears
    - Map light returns to normal color

16. Traffic light returns to normal
    - Manual click "NORMAL" or auto-timer
    - Same process as steps 7-13
    - Light returns to RED/normal operation
```

---

## 📝 Use Cases

### Use Case 1: System Monitoring

**Actor**: Control Room Operator

**Goal**: Monitor all active ambulances and traffic lights

**Steps**:
1. Operator logs in with credentials
2. Dashboard loads with real-time data
3. Views map showing:
   - All ambulance positions
   - All traffic light locations
   - Current states
4. Checks statistics panel:
   - 3 active ambulances
   - 12 connected ESP32 devices
   - Last update: 2 seconds ago
5. Monitors activity feed for events

**Outcome**: Operator has complete situational awareness

---

### Use Case 2: Emergency Response

**Actor**: Ambulance in Emergency

**Goal**: Clear path through traffic lights

**Steps**:
1. Ambulance driver activates emergency mode
2. GPS continuously sends location updates (every 1-3 seconds)
3. System detects ambulance approaching intersection (850m away)
4. Dashboard shows proximity alert
5. Traffic light automatically triggered to GREEN
6. ESP32 receives command and changes physical light
7. Ambulance safely passes through intersection
8. System detects ambulance has passed (1200m away)
9. Traffic light returns to normal operation

**Outcome**: Ambulance clears intersection safely and quickly

---

### Use Case 3: Manual Override

**Actor**: Admin Operator

**Goal**: Manually control specific traffic light

**Steps**:
1. Admin logs in with admin credentials
2. Views traffic light list in sidebar
3. Identifies light: "Main St & 1st Ave"
4. Current state: RED
5. Clicks "EMERGENCY" button
6. System sends command to ESP32-TL-001
7. Confirmation toast: "Command sent"
8. Light changes to GREEN on map
9. Activity feed logs action
10. After emergency passes, clicks "NORMAL"
11. Light returns to regular cycle

**Outcome**: Operator successfully controls traffic light

---

### Use Case 4: System Administration

**Actor**: System Administrator

**Goal**: Monitor system health and connections

**Steps**:
1. Admin logs in
2. Checks WebSocket status indicator:
   - Green badge: "Connected"
   - Shows "12 ESP32 Online"
3. Reviews activity feed for:
   - ESP32 connection events
   - Any disconnections
   - Error patterns
4. Uses test alert button to verify notifications
5. Checks statistics panel for system metrics

**Outcome**: Admin confirms system operating normally

---

### Use Case 5: New Traffic Light Registration

**Actor**: System Administrator

**Goal**: Add new traffic light to system

**Steps**:
1. Install ESP32 hardware at intersection
2. Configure ESP32 with:
   - WiFi credentials
   - Server URL: ws://server:3000/ws
   - Unique ID: ESP32-TL-015
3. Add to database:
   ```sql
   INSERT INTO traffic_lights (name, latitude, longitude, esp32_id)
   VALUES ('5th Ave & Oak St', 34.0522, -118.2437, 'ESP32-TL-015');
   ```
4. Power on ESP32
5. ESP32 connects to WebSocket server
6. Dashboard shows new device in list
7. Activity feed logs: "✅ ESP32-TL-015 connected"
8. Test control with EMERGENCY/NORMAL buttons

**Outcome**: New traffic light integrated into system

---

## 🎓 Summary

The Emergency Traffic Control System is a sophisticated real-time application that combines:

- **Frontend**: React/Next.js dashboard with live map and controls
- **Backend**: Node.js/FastAPI with WebSocket server
- **Database**: PostgreSQL (Supabase) for persistent storage
- **Hardware**: ESP32 microcontrollers for traffic light control
- **Real-time**: WebSocket bidirectional communication
- **Authentication**: Role-based access control
- **Automation**: Proximity detection and alerts

The system enables emergency vehicles to receive priority at intersections by:
1. Tracking ambulance GPS locations in real-time
2. Calculating proximity to traffic lights
3. Automatically triggering traffic light changes
4. Providing operators with monitoring and manual control
5. Logging all activities for audit and analysis

**Key Technologies**:
- TypeScript/JavaScript, Python
- Next.js, React, FastAPI
- WebSocket, REST APIs
- Supabase/PostgreSQL
- Leaflet maps
- ESP32 microcontrollers

**Core Features**:
- Real-time tracking
- Proximity detection (1km)
- Automatic traffic control
- Manual override capability
- Activity logging
- Statistics dashboard
- Secure authentication
- Responsive design

This system significantly reduces emergency response times by ensuring ambulances can navigate through intersections without delays.

---

## 📚 Additional Resources

- **Authentication**: See [AUTHENTICATION.md](AUTHENTICATION.md)
- **Dashboard Features**: See [DASHBOARD_FEATURES.md](DASHBOARD_FEATURES.md)
- **Database Setup**: See [DATABASE_SETUP.md](DATABASE_SETUP.md)
- **Docker Setup**: See [DOCKER_SETUP.md](DOCKER_SETUP.md)
- **ESP32 Setup**: See [ESP32_SETUP.md](ESP32_SETUP.md)
- **Quick Start**: See [QUICK_START.md](QUICK_START.md)

---

**End of Study Guide**
