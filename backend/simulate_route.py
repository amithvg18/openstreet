"""
Ambulance simulator script that moves Ambulance-01 along the Kerala SH1 route
from Pala through Pala Gate and Kidangoor to the Hospital.

This simulates real-time GPS updates to test the dynamic road-following routing.
"""

import os
import asyncio
from supabase import create_client
from dotenv import load_dotenv
from datetime import datetime
import sys

# Load environment variables from parent directory
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "")

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

# Route waypoints on Ettumannur-Pala Road → MC Road → Hospital
# Traffic Light 1: Ettumannur-Pala Road Junction (9.715, 76.595)
# Traffic Light 2: MC Road Junction (9.64, 76.55)
ROUTE_PATH = [
    {"lat": 9.7400, "lon": 76.5800, "name": "Ettumannur (Start)"},
    {"lat": 9.7300, "lon": 76.5850, "name": "On Ettumannur-Pala Road"},
    {"lat": 9.7220, "lon": 76.5900, "name": "Approaching Pala Junction"},
    {"lat": 9.7150, "lon": 76.5950, "name": "Ettumannur-Pala Road Junction - Traffic Light 1 - GREEN CORRIDOR ACTIVE"},
    {"lat": 9.7050, "lon": 76.5970, "name": "Past Pala Junction on Pala Road"},
    {"lat": 9.6900, "lon": 76.5900, "name": "En route on Pala Road"},
    {"lat": 9.6750, "lon": 76.5800, "name": "Approaching MC Road"},
    {"lat": 9.6600, "lon": 76.5700, "name": "Turning onto MC Road"},
    {"lat": 9.6500, "lon": 76.5600, "name": "On MC Road"},
    {"lat": 9.6400, "lon": 76.5500, "name": "MC Road Junction - Traffic Light 2 - GREEN CORRIDOR ACTIVE"},
    {"lat": 9.6200, "lon": 76.5350, "name": "Past MC Road Junction"},
    {"lat": 9.6050, "lon": 76.5280, "name": "Approaching Hospital"},
    {"lat": 9.5916, "lon": 76.5221, "name": "Hospital (Destination)"}
]

async def update_ambulance_position(lat: float, lon: float, location_name: str):
    """Update Ambulance-01 position in Supabase"""
    try:
        result = supabase.table('ambulances').update({
            'current_latitude': lat,
            'current_longitude': lon,
            'status': 'active',
            'last_update': datetime.utcnow().isoformat()
        }).eq('vehicle_number', 'Ambulance-01').execute()
        
        print(f"📍 Ambulance-01 at {location_name}: ({lat:.4f}, {lon:.4f})")
        return True
    except Exception as e:
        print(f"❌ Error updating position: {e}")
        return False

async def simulate_journey():
    """Simulate the ambulance journey along the route"""
    print("🚑 Starting Ambulance-01 simulation...")
    print(f"📍 Route: Ettumannur -> Pala -> MC Road -> Hospital")
    print(f"⏱️  Total waypoints: {len(ROUTE_PATH)}")
    print(f"⏱️  Update interval: 5 seconds per waypoint\n")
    
    for i, waypoint in enumerate(ROUTE_PATH):
        print(f"[{i+1}/{len(ROUTE_PATH)}] ", end="")
        await update_ambulance_position(
            waypoint['lat'],
            waypoint['lon'],
            waypoint['name']
        )
        
        # Wait before next update (simulate movement)
        if i < len(ROUTE_PATH) - 1:
            await asyncio.sleep(5)  # 5 seconds between updates
    
    print("\n✅ Journey complete! Ambulance-01 has reached the Hospital")
    print("   The backend should have triggered GREEN signals at junctions within 1km")

async def main():
    """Main entry point"""
    print("=" * 60)
    print("  Trafcon 360 - Ambulance Route Simulator")
    print("  Kerala Route: Ettumannur -> Pala -> MC Road -> Hospital")
    print("=" * 60)
    print()
    
    try:
        await simulate_journey()
    except KeyboardInterrupt:
        print("\n\n⚠️  Simulation interrupted by user")
    except Exception as e:
        print(f"\n❌ Simulation error: {e}")
    
    print("\n" + "=" * 60)

if __name__ == "__main__":
    asyncio.run(main())
