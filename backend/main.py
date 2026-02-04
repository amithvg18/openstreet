import sys
import os

# Add backend directory to path for imports
sys.path.insert(0, os.path.dirname(__file__))

# Python version check (disabled for compatibility with 3.13)
# Enforce Python 3.10
# if sys.version_info.major != 3 or sys.version_info.minor != 10:
#     print(f"Error: This application requires Python 3.10")
#     print(f"Current version: Python {sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}")
#     print(f"Please install Python 3.10 and try again.")
#     sys.exit(1)

print(f"ℹ️ Running on Python {sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}")

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request, HTTPException
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi_mqtt import FastMQTT, MQTTConfig
import asyncio
import logging
from typing import Dict, Set, Any, Optional
import json
from datetime import datetime
from pydantic import BaseModel, EmailStr
from dotenv import load_dotenv
from supabase import create_client, Client
from math import radians, sin, cos, sqrt, atan2
from ambulance_tracker import AmbulanceTracker

# Load environment variables
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

# Supabase Configuration
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    # Fallback or error if not found
    print("Warning: SUPABASE_URL or SUPABASE_KEY not set in environment.")

supabase: Client = create_client(SUPABASE_URL or "", SUPABASE_KEY or "")

# MQTT Configuration
mqtt_config = MQTTConfig(
    host=os.getenv("MQTT_BROKER", "broker.hivemq.com"),
    port=int(os.getenv("MQTT_PORT", 1883)),
    keepalive=60
)

app = FastAPI()

# Initialize MQTT
mqtt = FastMQTT(config=mqtt_config)
mqtt.init_app(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)

# Pydantic Models
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    vehicle_id: str
    vehicle_type: str

class LocationUpdate(BaseModel):
    user_id: str
    lat: float
    lon: float

# Constants
# Default to Pala Gate if not set
TRAFFIC_LIGHT_LAT = float(os.getenv("TRAFFIC_LIGHT_LAT", "9.6897"))
TRAFFIC_LIGHT_LON = float(os.getenv("TRAFFIC_LIGHT_LON", "76.6331"))
PROXIMITY_THRESHOLD_KM = float(os.getenv("PROXIMITY_THRESHOLD_KM", "1.0"))
MQTT_TOPIC = os.getenv("MQTT_TOPIC", "trafcon360/control")


# In-memory connection stores (kept simple for migration scaffold)
esp32_connections: Dict[str, WebSocket] = {}
client_connections: Set[WebSocket] = set()
connections_lock = asyncio.Lock()


# Helper Functions
def calculate_haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate distance between two points in kilometers using Haversine formula."""
    R = 6371  # Earth's radius in kilometers
    
    lat1_rad = radians(lat1)
    lat2_rad = radians(lat2)
    delta_lat = radians(lat2 - lat1)
    delta_lon = radians(lon2 - lon1)
    
    a = sin(delta_lat / 2) ** 2 + cos(lat1_rad) * cos(lat2_rad) * sin(delta_lon / 2) ** 2
    c = 2 * atan2(sqrt(a), sqrt(1 - a))
    
    distance = R * c
    return distance


# Global ambulance tracker instance
ambulance_tracker: Optional[AmbulanceTracker] = None


@app.on_event("startup")
async def startup_event():
    """Initialize ambulance tracking service on startup."""
    global ambulance_tracker
    logging.info("🚀 Initializing Trafcon 360 Backend Services...")
    
    # Initialize and start ambulance tracker
    try:
        ambulance_tracker = AmbulanceTracker(mqtt_client=mqtt)
        asyncio.create_task(ambulance_tracker.start_tracking())
        logging.info("✅ Ambulance Tracking Service started successfully")
    except Exception as e:
        logging.error(f"❌ Failed to start ambulance tracker: {e}")


# Authentication Endpoints
@app.post('/register')
async def register(request: RegisterRequest):
    """Register a new user with vehicle details."""
    try:
        # Validate vehicle_type
        valid_types = ['ambulance', 'firetruck', 'navigation_details']
        if request.vehicle_type not in valid_types:
            raise HTTPException(
                status_code=400, 
                detail=f"Invalid vehicle_type. Must be one of: {', '.join(valid_types)}"
            )
        
        # Sign up user with Supabase Auth
        auth_response = supabase.auth.sign_up({
            "email": request.email,
            "password": request.password
        })
        
        if not auth_response.user:
            raise HTTPException(status_code=400, detail="Failed to create user")
        
        user_id = auth_response.user.id
        
        # Insert profile data into profiles table
        profile_data = {
            "id": user_id,
            "email": request.email,
            "vehicle_id": request.vehicle_id,
            "vehicle_type": request.vehicle_type
        }
        
        profile_response = supabase.table("profiles").insert(profile_data).execute()
        
        logging.info(f"User registered: {request.email} with vehicle {request.vehicle_id}")
        
        return {
            "success": True,
            "user_id": user_id,
            "email": request.email,
            "vehicle_type": request.vehicle_type,
            "message": "Registration successful"
        }
        
    except Exception as e:
        logging.error(f"Registration error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# Proximity Logic Endpoint
@app.post('/update-location')
async def update_location(location: LocationUpdate):
    """Update vehicle location and trigger Green Corridor if needed."""
    try:
        # Fetch vehicle_type from profiles table
        profile_response = supabase.table("profiles").select("vehicle_type").eq("id", location.user_id).execute()
        
        if not profile_response.data:
            raise HTTPException(status_code=404, detail="User profile not found")
        
        vehicle_type = profile_response.data[0]["vehicle_type"]
        
        # Calculate distance to traffic light
        distance_km = calculate_haversine_distance(
            location.lat, location.lon, 
            TRAFFIC_LIGHT_LAT, TRAFFIC_LIGHT_LON
        )
        
        logging.info(f"Vehicle {location.user_id} distance: {distance_km:.2f} km, type: {vehicle_type}")
        
        # Trigger logic based on distance and vehicle type
        if distance_km < PROXIMITY_THRESHOLD_KM and vehicle_type in ['ambulance', 'firetruck']:
            # Publish MQTT message for GREEN CORRIDOR
            mqtt.publish(MQTT_TOPIC, "LANE_1_GREEN")
            
            logging.info(f"GREEN_CORRIDOR_ACTIVE for {vehicle_type} {location.user_id}")
            
            # Broadcast to connected clients
            await broadcast_to_clients({
                "type": "green_corridor_active",
                "user_id": location.user_id,
                "vehicle_type": vehicle_type,
                "distance": distance_km,
                "timestamp": datetime.utcnow().isoformat()
            })
            
            return {
                "success": True,
                "status": "GREEN_CORRIDOR_ACTIVE",
                "distance_km": round(distance_km, 2),
                "vehicle_type": vehicle_type,
                "mqtt_message": "LANE_1_GREEN"
            }
        else:
            # Publish NORMAL_FLOW
            mqtt.publish(MQTT_TOPIC, "NORMAL_FLOW")
            
            logging.info(f"NORMAL_FLOW for {location.user_id}")
            
            return {
                "success": True,
                "status": "NORMAL_FLOW",
                "distance_km": round(distance_km, 2),
                "vehicle_type": vehicle_type,
                "mqtt_message": "NORMAL_FLOW"
            }
            
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Location update error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get('/')
async def root():
    return {
        'message': 'Emergency Traffic Control System API',
        'status': 'running',
        'version': '1.0.0',
        'endpoints': {
            'docs': '/docs',
            'websocket': '/ws',
            'commands': '/send-command',
            'connection_check': '/is-connected/{esp32_id}',
            'broadcast': '/broadcast'
        }
    }


async def broadcast_to_clients(message: Any) -> int:
    message_obj = message
    success = 0
    dead_connections = []
    async with connections_lock:
        for ws in list(client_connections):
            try:
                await ws.send_json(message_obj)
                success += 1
            except Exception as e:
                logging.error('Error sending to client: %s', e)
                dead_connections.append(ws)
        for d in dead_connections:
            client_connections.discard(d)
    logging.info('Broadcasted %s to %d clients', message_obj.get('type') if isinstance(message_obj, dict) else '', success)
    return success


@app.websocket('/ws')
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    params = websocket.query_params
    client_type = params.get('type')
    esp32_id = params.get('esp32_id')

    if client_type == 'esp32' and esp32_id:
        logging.info(f'ESP32 connected: {esp32_id}')
        async with connections_lock:
            esp32_connections[esp32_id] = websocket

        await websocket.send_json({'type': 'connected', 'esp32_id': esp32_id})

        try:
            while True:
                data = await websocket.receive_text()
                try:
                    payload = json.loads(data)
                except Exception:
                    logging.error('Invalid JSON from ESP32 %s: %s', esp32_id, data)
                    continue

                logging.info('Message from ESP32 %s: %s', esp32_id, payload)

                await broadcast_to_clients({
                    'type': 'esp32_status',
                    'esp32_id': esp32_id,
                    'data': payload
                })

                if payload.get('type') == 'state_change':
                    logging.info('Traffic light %s changed to %s', esp32_id, payload.get('state'))

        except WebSocketDisconnect:
            logging.info(f'ESP32 disconnected: {esp32_id}')
            async with connections_lock:
                esp32_connections.pop(esp32_id, None)

            await broadcast_to_clients({'type': 'esp32_disconnected', 'esp32_id': esp32_id})

    elif client_type == 'client':
        logging.info('Web client connected - Dashboard will receive real-time updates')
        async with connections_lock:
            client_connections.add(websocket)

        await websocket.send_json({
            'type': 'connected',
            'connected_esp32s': list(esp32_connections.keys()),
            'message': 'Dashboard connected to Emergency Traffic Control System'
        })

        try:
            while True:
                # keep the connection open and ignore incoming messages from clients
                await websocket.receive_text()
        except WebSocketDisconnect:
            logging.info('Web client disconnected')
            async with connections_lock:
                client_connections.discard(websocket)
    else:
        logging.warning('Unknown client type: %s', client_type)
        await websocket.close()


@app.post('/send-command')
async def send_command(request: Request):
    payload = await request.json()
    esp32_id = payload.get('esp32_id')
    command = payload.get('command')

    async with connections_lock:
        ws = esp32_connections.get(esp32_id)

    if ws is None:
        logging.error('ESP32 %s not connected', esp32_id)
        return JSONResponse({'success': False, 'error': 'esp32_not_connected'}, status_code=404)

    try:
        await ws.send_json(command)
        await broadcast_to_clients({
            'type': 'traffic_light_update',
            'esp32_id': esp32_id,
            'command': command.get('command') if isinstance(command, dict) else command,
            'timestamp': datetime.utcnow().isoformat() + 'Z'
        })
        return {'success': True}
    except Exception as e:
        logging.error('Failed to send command to %s: %s', esp32_id, e)
        return JSONResponse({'success': False, 'error': str(e)}, status_code=500)


@app.get('/is-connected/{esp32_id}')
async def is_connected(esp32_id: str):
    async with connections_lock:
        ws = esp32_connections.get(esp32_id)
        connected = ws is not None
    return {'esp32_id': esp32_id, 'connected': connected}


@app.post('/broadcast')
async def broadcast_endpoint(request: Request):
    payload = await request.json()
    count = await broadcast_to_clients(payload)
    return {'broadcasted_to': count}


if __name__ == '__main__':
    import uvicorn
    # Use 'main:app' since we are running this script directly
    uvicorn.run('main:app', host='0.0.0.0', port=3001, log_level='info', reload=True)
