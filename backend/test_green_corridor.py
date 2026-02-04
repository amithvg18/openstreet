#!/usr/bin/env python3
"""
Test script for Green Corridor System
Tests registration and location update endpoints
"""

import requests
import json
from typing import Dict

# Configuration
BASE_URL = "http://localhost:3001"
REGISTER_URL = f"{BASE_URL}/register"
LOCATION_URL = f"{BASE_URL}/update-location"

# Traffic light location (Bangalore MG Road)
TRAFFIC_LIGHT_LAT = 12.9716
TRAFFIC_LIGHT_LON = 77.5946

def test_registration() -> str:
    """Test user registration endpoint"""
    print("\n" + "="*50)
    print("TEST 1: User Registration")
    print("="*50)
    
    payload = {
        "email": "test.ambulance@hospital.com",
        "password": "secure_password_123",
        "vehicle_id": "KA-01-TEST-9999",
        "vehicle_type": "ambulance"
    }
    
    print(f"\nSending registration request...")
    print(f"Payload: {json.dumps(payload, indent=2)}")
    
    try:
        response = requests.post(REGISTER_URL, json=payload)
        print(f"\nStatus Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"Response: {json.dumps(data, indent=2)}")
            print("\n✅ Registration SUCCESSFUL!")
            return data.get('user_id')
        else:
            print(f"Response: {response.text}")
            print("\n❌ Registration FAILED!")
            return None
            
    except Exception as e:
        print(f"\n❌ Error: {str(e)}")
        return None


def test_green_corridor(user_id: str):
    """Test Green Corridor activation (vehicle within 1km)"""
    print("\n" + "="*50)
    print("TEST 2: Green Corridor Activation")
    print("="*50)
    
    # Location VERY close to traffic light (should trigger Green Corridor)
    payload = {
        "user_id": user_id,
        "lat": TRAFFIC_LIGHT_LAT + 0.005,  # ~0.5km away
        "lon": TRAFFIC_LIGHT_LON + 0.005
    }
    
    print(f"\nSending location update (CLOSE to traffic light)...")
    print(f"Payload: {json.dumps(payload, indent=2)}")
    
    try:
        response = requests.post(LOCATION_URL, json=payload)
        print(f"\nStatus Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"Response: {json.dumps(data, indent=2)}")
            
            if data.get('status') == 'GREEN_CORRIDOR_ACTIVE':
                print("\n✅ GREEN CORRIDOR ACTIVATED!")
                print(f"   Distance: {data.get('distance_km')} km")
                print(f"   MQTT Message: {data.get('mqtt_message')}")
                print("   🟢 ESP32 should show GREEN LED ON")
            else:
                print("\n⚠️ Expected GREEN_CORRIDOR_ACTIVE but got:", data.get('status'))
        else:
            print(f"Response: {response.text}")
            print("\n❌ Location update FAILED!")
            
    except Exception as e:
        print(f"\n❌ Error: {str(e)}")


def test_normal_flow(user_id: str):
    """Test Normal Flow (vehicle beyond 1km)"""
    print("\n" + "="*50)
    print("TEST 3: Normal Flow")
    print("="*50)
    
    # Location FAR from traffic light (should NOT trigger Green Corridor)
    payload = {
        "user_id": user_id,
        "lat": TRAFFIC_LIGHT_LAT + 0.02,  # ~2km away
        "lon": TRAFFIC_LIGHT_LON + 0.02
    }
    
    print(f"\nSending location update (FAR from traffic light)...")
    print(f"Payload: {json.dumps(payload, indent=2)}")
    
    try:
        response = requests.post(LOCATION_URL, json=payload)
        print(f"\nStatus Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"Response: {json.dumps(data, indent=2)}")
            
            if data.get('status') == 'NORMAL_FLOW':
                print("\n✅ NORMAL FLOW MAINTAINED!")
                print(f"   Distance: {data.get('distance_km')} km")
                print(f"   MQTT Message: {data.get('mqtt_message')}")
                print("   🔴 ESP32 should show RED LED ON")
            else:
                print("\n⚠️ Expected NORMAL_FLOW but got:", data.get('status'))
        else:
            print(f"Response: {response.text}")
            print("\n❌ Location update FAILED!")
            
    except Exception as e:
        print(f"\n❌ Error: {str(e)}")


def main():
    """Run all tests"""
    print("\n")
    print("🚨" * 25)
    print("GREEN CORRIDOR SYSTEM - TEST SUITE")
    print("🚨" * 25)
    
    # Test 1: Registration
    user_id = test_registration()
    
    if not user_id:
        print("\n❌ Cannot proceed without user_id. Exiting.")
        return
    
    print(f"\n📝 Using User ID: {user_id}")
    
    # Test 2: Green Corridor Activation
    test_green_corridor(user_id)
    
    # Test 3: Normal Flow
    test_normal_flow(user_id)
    
    # Summary
    print("\n" + "="*50)
    print("TEST SUMMARY")
    print("="*50)
    print("\n✅ All tests completed!")
    print("\n📋 What to check:")
    print("   1. Check ESP32 Serial Monitor for MQTT messages")
    print("   2. Verify LED behavior:")
    print("      - Test 2: Green LED ON, Red LED OFF")
    print("      - Test 3: Red LED ON, Green LED OFF")
    print("   3. Check backend logs for distance calculations")
    print("\n" + "="*50 + "\n")


if __name__ == "__main__":
    main()
