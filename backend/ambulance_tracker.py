"""
Ambulance Tracking Service for Trafcon 360
Polls Supabase for Ambulance-01 location every 2 seconds,
calculates proximity to traffic lights using Haversine formula,
and triggers GREEN signal when within 1km radius.
"""

import asyncio
import logging
import os
from math import radians, sin, cos, sqrt, atan2
from datetime import datetime
from typing import Optional, Dict, List
from supabase import create_client, Client
from dotenv import load_dotenv

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Load environment variables
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

class AmbulanceTracker:
    """Tracks Ambulance-01 location and manages traffic light state changes."""
    
    def __init__(self, mqtt_client=None):
        """Initialize tracker with Supabase client and optional MQTT client."""
        self.supabase: Client = create_client(
            os.getenv("SUPABASE_URL", ""),
            os.getenv("SUPABASE_KEY", "")
        )
        self.mqtt_client = mqtt_client
        self.proximity_threshold_km = float(os.getenv("PROXIMITY_THRESHOLD_KM", "1.0"))
        self.polling_interval = 2  # seconds
        self.ambulance_id = "Ambulance-01"
        self.mqtt_topic = "trafcon360/control"
        self.active_lights: Dict[str, str] = {}  # Track current state of lights
        self.previous_states: Dict[str, str] = {}  # Store previous state before GREEN
        
    def calculate_haversine_distance(
        self, 
        lat1: float, 
        lon1: float, 
        lat2: float, 
        lon2: float
    ) -> float:
        """
        Calculate distance between two GPS coordinates using Haversine formula.
        
        Args:
            lat1, lon1: Ambulance latitude, longitude
            lat2, lon2: Traffic light latitude, longitude
            
        Returns:
            Distance in kilometers
        """
        R = 6371  # Earth's radius in kilometers
        
        lat1_rad = radians(lat1)
        lat2_rad = radians(lat2)
        delta_lat = radians(lat2 - lat1)
        delta_lon = radians(lon2 - lon1)
        
        a = sin(delta_lat / 2) ** 2 + cos(lat1_rad) * cos(lat2_rad) * sin(delta_lon / 2) ** 2
        c = 2 * atan2(sqrt(a), sqrt(1 - a))
        
        distance = R * c
        return distance
    
    def get_ambulance_location(self) -> Optional[Dict]:
        """
        Fetch current location of Ambulance-01 from Supabase.
        
        Returns:
            Dictionary with ambulance data or None if not found
        """
        try:
            response = self.supabase.table('ambulances').select(
                'id, vehicle_number, current_latitude, current_longitude, status, last_update'
            ).eq('vehicle_number', self.ambulance_id).single().execute()
            
            data = response.data
            if data and data['current_latitude'] and data['current_longitude']:
                logger.info(
                    f"📍 {self.ambulance_id} location: "
                    f"({data['current_latitude']}, {data['current_longitude']})"
                )
                return data
            return None
        except Exception as e:
            logger.error(f"Error fetching ambulance location: {e}")
            return None
    
    def get_traffic_lights(self) -> List[Dict]:
        """
        Fetch all traffic lights from Supabase.
        
        Returns:
            List of traffic light records ordered by name
        """
        try:
            response = self.supabase.table('traffic_lights').select(
                'id, name, latitude, longitude, esp32_id, current_state, proximity_radius'
            ).order('name').execute()
            
            return response.data or []
        except Exception as e:
            logger.error(f"Error fetching traffic lights: {e}")
            return []
    
    def update_traffic_light_state(
        self, 
        light_id: str, 
        esp32_id: str,
        new_state: str
    ) -> bool:
        """
        Update traffic light state in Supabase.
        
        Args:
            light_id: UUID of traffic light
            esp32_id: ESP32 identifier
            new_state: 'GREEN' or 'NORMAL'
            
        Returns:
            True if successful, False otherwise
        """
        try:
            self.supabase.table('traffic_lights').update({
                'current_state': new_state,
                'last_update': datetime.utcnow().isoformat()
            }).eq('id', light_id).execute()
            
            logger.info(f"✅ Updated {esp32_id} to {new_state}")
            return True
        except Exception as e:
            logger.error(f"Error updating traffic light state: {e}")
            return False
    
    def log_control_event(
        self, 
        ambulance_id: str, 
        traffic_light_id: str,
        distance: float
    ) -> bool:
        """
        Log the control event to Supabase for audit trail.
        
        Args:
            ambulance_id: UUID of ambulance
            traffic_light_id: UUID of traffic light
            distance: Distance calculated in km
            
        Returns:
            True if successful
        """
        try:
            self.supabase.table('control_events').insert({
                'ambulance_id': ambulance_id,
                'traffic_light_id': traffic_light_id,
                'command': 'GREEN',
                'trigger_type': 'proximity',
                'distance': int(distance * 1000)  # Store in meters
            }).execute()
            
            return True
        except Exception as e:
            logger.error(f"Error logging control event: {e}")
            return False
    
    def publish_mqtt_command(self, traffic_light_id: str, esp32_id: str, state: str):
        """
        Publish command to MQTT broker.
        
        Args:
            traffic_light_id: UUID of traffic light
            esp32_id: ESP32 identifier
            state: 'GREEN' or 'NORMAL'
        """
        if not self.mqtt_client:
            logger.warning("MQTT client not configured")
            return
        
        try:
            payload = {
                "command": state,
                "traffic_light_id": traffic_light_id,
                "esp32_id": esp32_id,
                "timestamp": datetime.utcnow().isoformat(),
                "priority": "ambulance" if state == "GREEN" else "normal"
            }
            
            # Publish to MQTT
            self.mqtt_client.publish(self.mqtt_topic, str(payload))
            logger.info(f"📤 Published to {self.mqtt_topic}: {payload}")
        except Exception as e:
            logger.error(f"Error publishing to MQTT: {e}")
    
    async def check_proximity(self):
        """
        Check if Ambulance-01 is within proximity of any traffic light.
        If within range, trigger GREEN signal and publish to MQTT.
        If out of range, restore previous state.
        """
        try:
            # Get ambulance location
            ambulance_data = self.get_ambulance_location()
            if not ambulance_data:
                logger.warning(f"❌ Could not retrieve {self.ambulance_id} location")
                return
            
            amb_lat = ambulance_data['current_latitude']
            amb_lon = ambulance_data['current_longitude']
            ambulance_id = ambulance_data['id']
            
            # Get all traffic lights
            traffic_lights = self.get_traffic_lights()
            logger.info(f"🚦 Processing {len(traffic_lights)} traffic lights")
            for tl in traffic_lights:
                logger.info(f"   - {tl['name']} (ID: {tl['id'][:8]}..., ESP32: {tl['esp32_id']})")
                logger.info(f"     Current DB State: {tl['current_state']}, In active_lights: {tl['id'] in self.active_lights}")
            
            for light in traffic_lights:
                light_lat = light['latitude']
                light_lon = light['longitude']
                
                # Calculate distance using Haversine
                distance_km = self.calculate_haversine_distance(
                    amb_lat, amb_lon, light_lat, light_lon
                )
                
                light_name = light['name']
                esp32_id = light['esp32_id']
                light_id = light['id']
                current_state = light['current_state']
                
                logger.info(
                    f"📏 Distance to {light_name}: {distance_km:.3f} km "
                    f"(Threshold: {self.proximity_threshold_km} km)"
                )
                
                # Check if within proximity threshold
                if distance_km <= self.proximity_threshold_km:
                    # Trigger GREEN if not already triggered in this session
                    # Check both active_lights dict AND database state
                    if light_id not in self.active_lights or current_state != 'GREEN':
                        logger.info(f"🚨 {self.ambulance_id} within range of {light_name}!")
                        logger.info(f"   Current light state: {current_state}, Light ID: {light_id}")
                        logger.info(f"   In active_lights: {light_id in self.active_lights}")
                        
                        # Store the previous state before changing to GREEN (if not already GREEN)
                        if current_state != 'GREEN':
                            self.previous_states[light_id] = current_state
                            logger.info(f"   Stored previous state: {current_state}")
                        
                        # Update traffic light state to GREEN
                        self.update_traffic_light_state(light_id, esp32_id, 'GREEN')
                        
                        # Log the event
                        self.log_control_event(ambulance_id, light_id, distance_km)
                        
                        # Publish to MQTT
                        self.publish_mqtt_command(light_id, esp32_id, 'GREEN')
                        
                        # Mark as active
                        self.active_lights[light_id] = 'GREEN'
                        logger.info(f"   Active lights now: {list(self.active_lights.keys())}")
                    else:
                        # Already triggered in this session, just log it
                        logger.debug(f"   {light_name} already active in this session")
                else:
                    # If ambulance left the area, restore previous state
                    if light_id in self.active_lights:
                        logger.info(f"📍 {self.ambulance_id} left {light_name} radius")
                        logger.info(f"   Light ID: {light_id}")
                        
                        # Restore previous state (default to RED if no previous state stored)
                        previous_state = self.previous_states.get(light_id, 'RED')
                        logger.info(f"   Restoring to previous state: {previous_state}")
                        
                        self.update_traffic_light_state(light_id, esp32_id, previous_state)
                        self.publish_mqtt_command(light_id, esp32_id, previous_state)
                        
                        # Remove from active lights
                        del self.active_lights[light_id]
                        logger.info(f"   Active lights now: {list(self.active_lights.keys())}")
                        
        except Exception as e:
            logger.error(f"Error in proximity check: {e}")
    
    async def start_tracking(self):
        """
        Start the continuous tracking loop.
        Polls Supabase every 2 seconds for ambulance location.
        """
        logger.info("🚀 Starting Ambulance Tracking Service...")
        logger.info(f"   Monitoring: {self.ambulance_id}")
        logger.info(f"   Proximity Threshold: {self.proximity_threshold_km} km")
        logger.info(f"   Polling Interval: {self.polling_interval} seconds")
        logger.info(f"   MQTT Topic: {self.mqtt_topic}")
        
        while True:
            try:
                await self.check_proximity()
            except Exception as e:
                logger.error(f"Error in tracking loop: {e}")
            
            await asyncio.sleep(self.polling_interval)


# Standalone function to be called from main.py
async def start_ambulance_tracking(mqtt_client=None):
    """Initialize and start the ambulance tracking service."""
    tracker = AmbulanceTracker(mqtt_client)
    await tracker.start_tracking()
