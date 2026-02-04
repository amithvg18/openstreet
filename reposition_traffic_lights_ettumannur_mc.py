#!/usr/bin/env python3
"""
Script to reposition traffic lights on Ettumannur-Pala Road and MC Road
Route: Ettumannur → Pala Road → MC Road → Destination (Hospital)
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
print("TRAFFIC LIGHTS REPOSITIONING - ETTUMANNUR-PALA TO MC ROAD")
print("=" * 70)

# Traffic Light 1 - Ettumannur-Pala Road (near Pala entrance)
# Positioned on the Ettumannur-Pala road
tl1_lat = 9.7150
tl1_lon = 76.5950
tl1_name = "Ettumannur-Pala Road Junction"

# Traffic Light 2 - MC Road (Muvattupuzha-Cherthala Road, near Kidangoor)
# Positioned where Pala road meets MC road
tl2_lat = 9.6400
tl2_lon = 76.5500
tl2_name = "MC Road Junction"

# Calculate distance
distance = calculate_distance(tl1_lat, tl1_lon, tl2_lat, tl2_lon)

print(f"\n📍 New Traffic Light Coordinates:")
print(f"\n{tl1_name} (Traffic Light 1):")
print(f"   Latitude: {tl1_lat}")
print(f"   Longitude: {tl1_lon}")
print(f"   Road: Ettumannur-Pala Road")
print(f"   ESP32: ESP32_CH_001")

print(f"\n{tl2_name} (Traffic Light 2):")
print(f"   Latitude: {tl2_lat}")
print(f"   Longitude: {tl2_lon}")
print(f"   Road: MC Road (Muvattupuzha-Cherthala)")
print(f"   ESP32: ESP32_KD_002")

print(f"\n📏 Distance between traffic lights: {distance:.2f} km")
if distance >= 1.0:
    print(f"✅ Traffic lights are {distance:.2f} km apart (ACCEPTABLE - minimum 1 km)")
else:
    print(f"❌ Traffic lights are only {distance:.2f} km apart (NEEDS ADJUSTMENT)")

# Update Pala Entrance to Ettumannur-Pala Road Junction
print(f"\n🔄 Updating Traffic Light 1 to {tl1_name}...")
supabase.table("traffic_lights").update({
    "name": tl1_name,
    "latitude": tl1_lat,
    "longitude": tl1_lon,
    "proximity_radius": 1000  # 1 km radius
}).eq("esp32_id", "ESP32_CH_001").execute()
print(f"✅ {tl1_name} updated")

# Update Kidangoor Junction to MC Road Junction
print(f"🔄 Updating Traffic Light 2 to {tl2_name}...")
supabase.table("traffic_lights").update({
    "name": tl2_name,
    "latitude": tl2_lat,
    "longitude": tl2_lon,
    "proximity_radius": 1000  # 1 km radius
}).eq("esp32_id", "ESP32_KD_002").execute()
print(f"✅ {tl2_name} updated")

# Display updated traffic lights
print(f"\n=== UPDATED TRAFFIC LIGHTS ===")
response = supabase.table("traffic_lights").select("*").execute()
for i, light in enumerate(response.data, 1):
    if light['esp32_id'] in ['ESP32_CH_001', 'ESP32_KD_002']:
        print(f"{i}. {light['name']}: ({light['latitude']}, {light['longitude']}) - {light['esp32_id']}")

print("\n" + "=" * 70)
print("✅ Traffic lights repositioned on the new route:")
print(f"   Route: Ettumannur → Pala Road → MC Road → Hospital")
print(f"   TL1: {tl1_name}")
print(f"   TL2: {tl2_name}")
print(f"   Distance: {distance:.2f} km apart")
print("=" * 70 + "\n")
