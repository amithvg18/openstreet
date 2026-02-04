"""
Script to initialize Ambulance-01 with valid starting coordinates at Pala
This ensures the routing can start immediately.
"""

import os
from supabase import create_client
from dotenv import load_dotenv
from datetime import datetime

# Load environment variables
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "")

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

# Pala starting coordinates (from user's specification)
PALA_START = {
    "latitude": 9.7105,
    "longitude": 76.6745
}

def initialize_ambulance():
    """Initialize Ambulance-01 with Pala starting position"""
    try:
        # Check if Ambulance-01 exists
        response = supabase.table('ambulances').select('*').eq('vehicle_number', 'Ambulance-01').execute()
        
        if not response.data:
            # Create ambulance if it doesn't exist
            print("Creating Ambulance-01...")
            result = supabase.table('ambulances').insert({
                'vehicle_number': 'Ambulance-01',
                'current_latitude': PALA_START['latitude'],
                'current_longitude': PALA_START['longitude'],
                'status': 'active',
                'last_update': datetime.utcnow().isoformat()
            }).execute()
            print(f"✅ Created Ambulance-01 at Pala ({PALA_START['latitude']}, {PALA_START['longitude']})")
        else:
            # Update existing ambulance to Pala position
            print("Updating Ambulance-01 position...")
            result = supabase.table('ambulances').update({
                'current_latitude': PALA_START['latitude'],
                'current_longitude': PALA_START['longitude'],
                'status': 'active',
                'last_update': datetime.utcnow().isoformat()
            }).eq('vehicle_number', 'Ambulance-01').execute()
            print(f"✅ Updated Ambulance-01 to Pala ({PALA_START['latitude']}, {PALA_START['longitude']})")
        
        return True
        
    except Exception as e:
        print(f"❌ Error initializing ambulance: {e}")
        return False

if __name__ == "__main__":
    print("🚑 Initializing Ambulance-01 at Pala starting position...")
    initialize_ambulance()
    print("\n✅ Ambulance-01 is ready for routing!")
    print("   The map will now show the road-following route from Pala to Hospital")
