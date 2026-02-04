# Enhanced Emergency Traffic Control Dashboard

## 🎯 Features

### Real-Time Monitoring
- **Live Statistics Panel**: Track active ambulances, connected ESP32 devices, controlled traffic lights, and system updates
- **WebSocket Status Indicator**: Visual confirmation of real-time connection with animated pulse effect
- **Activity Feed**: Scrollable feed showing all system events with timestamps and severity levels

### Emergency Management
- **Proximity Alerts**: Automatic detection when ambulances are within 1km of traffic lights
- **Visual Emergency Banner**: Prominent red alert section showing active emergencies
- **Traffic Light Status Display**: Grid view of all traffic lights with emergency state indicators

### Interactive Map
- **Live Tracking**: Real-time ambulance positions with route visualization
- **Traffic Light Markers**: Color-coded markers showing current light states
- **Proximity Circles**: Visual representation of 1km detection radius

### Manual Controls
- **Traffic Light Override**: Emergency/Normal state toggle for each light
- **Test Alert Button**: Verify alert system functionality
- **Individual Light Control**: Manage each traffic light independently

## 📊 Dashboard Components

### Statistics Panel (`components/dashboard/StatisticsPanel.tsx`)
Displays four key metrics:
- Active Ambulances count
- Connected ESP32 devices with online status
- Total traffic lights controlled
- Last update timestamp with total updates

### Activity Feed (`components/dashboard/ActivityFeed.tsx`)
Real-time event log showing:
- 🚑 Ambulance location updates
- 🚦 Traffic light state changes
- 🚨 Emergency proximity alerts
- ✅ ESP32 device connections
- ❌ Device disconnections

Color-coded by severity:
- **Red**: Critical emergency alerts
- **Yellow**: Warnings (light changes, disconnections)
- **White**: Informational updates

### WebSocket Status (`components/dashboard/WebSocketStatus.tsx`)
Live connection indicator:
- Green badge with pulse animation when connected
- Red badge when disconnected
- ESP32 device count when online

## 🚀 Running the Dashboard

### Start the Server
```bash
npm install
npm run dev
```

Dashboard will be available at `http://localhost:3000`

### WebSocket Connection
The dashboard automatically connects to `ws://localhost:3000/ws?type=client`

### Testing
1. Click **🧪 TEST ALERT** button to verify alert system
2. Watch activity feed for real-time events
3. Check WebSocket status indicator (should be green with pulse)

## 🛠️ Technical Details

### State Management
- React hooks for local state
- WebSocket for real-time updates
- Automatic reconnection on disconnect

### Data Flow
1. WebSocket receives events from server
2. Events update statistics and activity feed
3. Database polling refreshes ambulance/light data every 3-10 seconds
4. Proximity checks run every 2 seconds

### Performance
- Activity feed limited to 50 most recent events
- Emergency alerts expire after 60 seconds
- Optimized re-renders with proper React dependencies

## 📱 Responsive Design
- Desktop: 3-column layout (map + 2 sidebars)
- Tablet: 2-column layout
- Mobile: Single column stack

## 🎨 UI Components
Built with shadcn/ui:
- Cards, Badges, Buttons
- ScrollArea for activity feed
- Toast notifications for alerts
- Lucide icons throughout
