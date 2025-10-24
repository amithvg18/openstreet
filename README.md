# Emergency Traffic Control System

A full-stack real-time system for tracking ambulances and automatically controlling traffic lights to provide clear paths for emergency vehicles.

## Features

- **Real-time Map Visualization**: OpenStreetMap with live ambulance tracking
- **Automatic Traffic Control**: ESP32-based traffic lights respond to ambulance proximity
- **WebSocket Communication**: Real-time updates between server, browsers, and ESP32 devices
- **Manual Override**: Dashboard controls for testing and emergency override
- **GPS Tracking**: Accept real GPS data from mobile devices
- **Proximity Detection**: Automatic green light when ambulance within configurable radius
- **Event Logging**: Complete audit trail of all control events

## Tech Stack

- **Frontend**: Next.js 13, React, TypeScript, Tailwind CSS
- **Map**: Leaflet.js with OpenStreetMap
- **Database**: Supabase (PostgreSQL)
- **Real-time**: WebSocket (ws library)
- **Hardware**: ESP32 microcontroller
- **UI Components**: shadcn/ui

## Architecture

```
┌─────────────────┐         ┌──────────────┐         ┌─────────────┐
│   Ambulance     │         │   Next.js    │         │   ESP32     │
│  (Mobile GPS)   │────────▶│   Server     │◀────────│Traffic Light│
└─────────────────┘  HTTP   └──────────────┘ WebSocket└─────────────┘
                              │          │
                              │          │
                         WebSocket   Supabase
                              │          │
                              ▼          ▼
                      ┌─────────────────────┐
                      │   Web Dashboard     │
                      │  (Real-time Map)    │
                      └─────────────────────┘
```

## Getting Started

### Prerequisites

- Node.js 18+
- Supabase account
- ESP32 development board (optional, for hardware)

### Installation

1. **Clone and install dependencies**:
   ```bash
   npm install
   ```

2. **Set up environment variables**:
   The `.env` file should already contain:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. **Set up database**:
   Follow instructions in `DATABASE_SETUP.md` to create all required tables.

4. **Run the development server**:
   ```bash
   npm run dev
   ```

5. **Open the dashboard**:
   Navigate to `http://localhost:3000`

## Configuration

### Database Setup

See `DATABASE_SETUP.md` for complete SQL setup instructions.

Required tables:
- `ambulances` - Vehicle registration and real-time location
- `traffic_lights` - Traffic light locations and ESP32 mapping
- `tracking_logs` - Historical GPS data
- `control_events` - Traffic light command history

### ESP32 Setup

See `ESP32_SETUP.md` for:
- Hardware wiring diagram
- Arduino code
- WiFi configuration
- WebSocket connection setup

### Mobile GPS Tracking

See `MOBILE_APP_GUIDE.md` for:
- Android/iOS app examples
- HTTP API usage
- GPS tracking apps configuration
- Testing scripts

## API Endpoints

### Ambulance Management

**Get all ambulances**:
```bash
GET /api/ambulances
```

**Register new ambulance**:
```bash
POST /api/ambulances
Content-Type: application/json

{
  "vehicle_number": "AMB-001"
}
```

**Update ambulance location**:
```bash
POST /api/ambulance/update
Content-Type: application/json

{
  "ambulance_id": "uuid",
  "latitude": 40.7128,
  "longitude": -74.0060,
  "speed": 45
}
```

### Traffic Light Management

**Get all traffic lights**:
```bash
GET /api/traffic-lights
```

**Register new traffic light**:
```bash
POST /api/traffic-lights
Content-Type: application/json

{
  "name": "Main St & 5th Ave",
  "latitude": 40.7128,
  "longitude": -74.0060,
  "esp32_id": "ESP32-001",
  "proximity_radius": 100
}
```

**Manual override**:
```bash
POST /api/traffic-lights/override
Content-Type: application/json

{
  "traffic_light_id": "uuid",
  "command": "GREEN"
}
```

## WebSocket Protocol

### Client Connection
```javascript
const ws = new WebSocket('ws://localhost:3000/ws?type=client');
```

### ESP32 Connection
```
ws://localhost:3000/ws?type=esp32&esp32_id=ESP32-001
```

### Messages

**To ESP32** (Traffic light command):
```json
{
  "command": "GREEN",
  "priority": "ambulance",
  "traffic_light_id": "uuid"
}
```

**From ESP32** (Status update):
```json
{
  "type": "status",
  "status": "GREEN",
  "esp32_id": "ESP32-001"
}
```

## Project Structure

```
├── app/
│   ├── api/
│   │   ├── ambulance/update/    # GPS update endpoint
│   │   ├── ambulances/          # Ambulance CRUD
│   │   └── traffic-lights/      # Traffic light management
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                 # Main dashboard
├── components/
│   ├── dashboard/
│   │   ├── AmbulanceCard.tsx    # Ambulance status card
│   │   └── TrafficLightCard.tsx # Traffic light control card
│   ├── map/
│   │   └── MapView.tsx          # Leaflet map component
│   └── ui/                      # shadcn/ui components
├── lib/
│   ├── distance.ts              # Haversine distance calculation
│   ├── supabase-client.ts       # Client-side Supabase
│   ├── supabase-server.ts       # Server-side Supabase
│   ├── types.ts                 # TypeScript types
│   ├── utils.ts                 # Utilities
│   └── websocket-manager.ts     # ESP32 WebSocket manager
├── server.js                    # Custom server with WebSocket
├── DATABASE_SETUP.md            # Database setup guide
├── ESP32_SETUP.md               # Hardware setup guide
├── MOBILE_APP_GUIDE.md          # Mobile GPS tracking guide
└── README.md
```

## How It Works

1. **Ambulance sends GPS**: Mobile device sends location via HTTP POST
2. **Server processes location**: Calculates distance to all traffic lights
3. **Proximity detection**: If within radius, triggers traffic light
4. **ESP32 receives command**: WebSocket message sent to ESP32
5. **Light changes**: ESP32 controls GPIO pins to change light
6. **Dashboard updates**: All connected clients see real-time updates
7. **Event logging**: All actions stored in database

## Testing

### Without Hardware

1. **Simulate ambulance movement**:
   ```bash
   # Use the Python script in MOBILE_APP_GUIDE.md
   python simulate_ambulance.py
   ```

2. **Test manual override**:
   - Open dashboard
   - Go to Traffic Lights tab
   - Click green/normal buttons

### With ESP32

1. Upload code from `ESP32_SETUP.md`
2. Register traffic light with matching ESP32 ID
3. Send ambulance GPS data
4. Watch lights change automatically

## Production Deployment

### Environment Variables
```env
NEXT_PUBLIC_SUPABASE_URL=your_production_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_production_key
NODE_ENV=production
```

### Build and Start
```bash
npm run build
npm start
```

### Deployment Platforms

- **Vercel**: Deploy with WebSocket support
- **Railway**: One-click deployment
- **AWS/GCP**: Full control with VPS
- **Docker**: Containerized deployment

## Security Considerations

- Use HTTPS/WSS in production
- Implement authentication for API endpoints
- Validate GPS coordinates
- Rate limit requests
- Secure ESP32 connections with tokens
- Enable RLS policies in Supabase

## Troubleshooting

### Map not loading
- Check if Leaflet CSS is imported
- Verify dynamic import with `ssr: false`
- Check browser console for errors

### WebSocket connection failed
- Ensure custom server is running (`node server.js`)
- Check firewall settings
- Verify WebSocket port is accessible

### ESP32 not connecting
- Verify WiFi credentials
- Check server IP address
- Ensure port 3000 is open
- Check WebSocket URL format

### GPS updates not showing
- Verify ambulance_id is valid UUID
- Check API endpoint URL
- Review server logs
- Test with curl first

## Contributing

This is a production-ready template. To customize:

1. Adjust proximity radius per traffic light
2. Add authentication for API endpoints
3. Implement ambulance status workflow
4. Add SMS/email notifications
5. Create admin dashboard
6. Add route optimization

## License

MIT License - Free to use for emergency services and educational purposes.

## Support

For issues or questions:
- Check documentation files (DATABASE_SETUP.md, ESP32_SETUP.md, MOBILE_APP_GUIDE.md)
- Review server logs
- Test components individually
- Verify database tables exist

## Acknowledgments

- OpenStreetMap for map data
- Leaflet.js for mapping library
- Supabase for real-time database
- shadcn/ui for UI components
