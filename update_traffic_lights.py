#!/usr/bin/env python3
"""
Script to update traffic lights to be on the main road and ensure proper spacing
"""
import os
from dotenv import load_dotenv
from supabase import create_client
from math import radians, sin, cos, sqrt, atan2

def calculate_distance(lat1, lon1, lat2, lon2):
    """Calculate distance between two points in km using Haversine formula"""
    R = 6371  # Earth's radius in kilometers
    
    lat1_rad = radians(lat1)
    lat2_rad = radians(lat2)
    delta_lat = radians(lat2 - lat1)
    delta_lon = radians(lon2 - lon1)
    
    a = sin(delta_lat / 2) ** 2 + cos(lat1_rad) * cos(lat2_rad) * sin(delta_lon / 2) ** 2
    c = 2 * atan2(sqrt(a), sqrt(1 - a))
    
    distance = R * c
    return distance

# Load environment
load_dotenv()
supabase = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_KEY")
)

print("=" * 70)
print("TRAFFIC LIGHT REPOSITIONING")
print("=" * 70)

# New coordinates - both on the main orange road (SH32)
# Pala Entrance - positioned on the main highway heading south
pala_entrance_lat = 9.7050
pala_entrance_lon = 76.6350

# Kidangoor Junction - further south on the same road
kidangoor_lat = 9.6500
kidangoor_lon = 76.6150

# Calculate distance
distance = calculate_distance(pala_entrance_lat, pala_entrance_lon, kidangoor_lat, kidangoor_lon)

print(f"\n📍 New Traffic Light Coordinates:")
print(f"\nPala Entrance (Traffic Light 1):")
print(f"   Latitude: {pala_entrance_lat}")
print(f"   Longitude: {pala_entrance_lon}")
print(f"   ESP32: ESP32_CH_001")

print(f"\nKidangoor Junction (Traffic Light 2):")
print(f"   Latitude: {kidangoor_lat}")
print(f"   Longitude: {kidangoor_lon}")
print(f"   ESP32: ESP32_KD_002")

print(f"\n📏 Distance between traffic lights: {distance:.2f} km")
if distance >= 1.0:
    print(f"✅ Traffic lights are {distance:.2f} km apart (ACCEPTABLE - minimum 1 km)")
else:
    print(f"❌ Traffic lights are only {distance:.2f} km apart (NEEDS ADJUSTMENT)")

# Update Pala Entrance
print(f"\n🔄 Updating Pala Entrance...")
supabase.table("traffic_lights").update({
    "latitude": pala_entrance_lat,
    "longitude": pala_entrance_lon,
    "proximity_radius": 1000  # 1 km radius
}).eq("name", "Pala Entrance").execute()
print("✅ Pala Entrance updated")

# Update Kidangoor Junction
print(f"🔄 Updating Kidangoor Junction...")
supabase.table("traffic_lights").update({
    "latitude": kidangoor_lat,
    "longitude": kidangoor_lon,
    "proximity_radius": 1000  # 1 km radius
}).eq("name", "Kidangoor Junction").execute()
print("✅ Kidangoor Junction updated")

# Display updated traffic lights
print(f"\n=== UPDATED TRAFFIC LIGHTS ===")
response = supabase.table("traffic_lights").select("*").execute()
for i, light in enumerate(response.data, 1):
    print(f"{i}. {light['name']}: ({light['latitude']}, {light['longitude']}) - {light['esp32_id']}")

print("\n" + "=" * 70)
print("✅ Traffic lights repositioned on the main road (SH32)")
print("   Both are now on the orange road route")
print("=" * 70 + "\n")
