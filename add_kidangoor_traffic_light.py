#!/usr/bin/env python3
"""
Script to add Kidangoor Junction traffic light to the database
"""
import os
from dotenv import load_dotenv
from supabase import create_client

# Load environment
load_dotenv()
supabase = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_KEY")
)

print("=" * 60)
print("TRAFFIC LIGHT CONFIGURATION")
print("=" * 60)

# Get existing traffic lights
response = supabase.table("traffic_lights").select("*").execute()
print("\n=== CURRENT TRAFFIC LIGHTS ===")
for light in response.data:
    print(f"  ✓ {light['name']}: ({light['latitude']}, {light['longitude']}) - {light['esp32_id']}")

# Check if Kidangoor exists
kidangoor_exists = any(
    "kidangoor" in light["name"].lower() 
    for light in response.data
)

if not kidangoor_exists:
    print("\n📍 Adding Kidangoor Junction Traffic Light...")
    result = supabase.table("traffic_lights").insert({
        "name": "Kidangoor Junction",
        "esp32_id": "ESP32-002",
        "latitude": 9.6642,
        "longitude": 76.6387,
        "proximity_radius": 1000,
        "current_state": "NORMAL"
    }).execute()
    print(f"✅ Kidangoor Junction added!")
    print(f"   Location: (9.6642, 76.6387)")
    print(f"   ESP32 ID: ESP32-002")
    print(f"   Proximity Radius: 1000m (1km)")
else:
    print("\n✅ Kidangoor Junction already exists!")

print("\n=== UPDATED TRAFFIC LIGHTS ===")
response = supabase.table("traffic_lights").select("*").execute()
for light in response.data:
    print(f"  ✓ {light['name']}: ({light['latitude']}, {light['longitude']}) - {light['esp32_id']}")

print("\n" + "=" * 60)
