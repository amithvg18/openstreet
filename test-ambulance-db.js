// Load environment variables from .env file
require('dotenv').config();

// Get Supabase configuration from environment variables
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Validate environment variables
if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SERVICE_ROLE_KEY) {
  console.error('❌ Missing environment variables!');
  console.error('Please make sure .env file contains:');
  console.error('- NEXT_PUBLIC_SUPABASE_URL');
  console.error('- NEXT_PUBLIC_SUPABASE_ANON_KEY');
  console.error('- SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

console.log('✅ Environment variables loaded successfully');
console.log(`📡 Supabase URL: ${SUPABASE_URL}`);
console.log(`🔑 Using anon key: ${SUPABASE_ANON_KEY.substring(0, 20)}...`);
console.log(`🔐 Using service role key: ${SERVICE_ROLE_KEY.substring(0, 20)}...`);
console.log('');

// Simple fetch implementation for Node.js
const https = require('https');
const http = require('http');

function fetch(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const protocol = urlObj.protocol === 'https:' ? https : http;
    
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: options.headers || {}
    };

    const req = protocol.request(requestOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          ok: res.statusCode >= 200 && res.statusCode < 300,
          status: res.statusCode,
          json: () => Promise.resolve(JSON.parse(data)),
          text: () => Promise.resolve(data)
        });
      });
    });

    req.on('error', reject);
    
    if (options.body) {
      req.write(options.body);
    }
    
    req.end();
  });
}

// Two test ambulances starting 2km away from traffic lights - will trigger 1km alerts
const AMBULANCES = [
  {
    vehicle_number: 'KA-01-EM-1234',
    currentPosition: { lat: 12.9500, lng: 77.5800 }, // Starting 2km away from traffic lights
    targetIndex: 0, // Index of target waypoint
    interpolationProgress: 0, // Progress between current and target (0-1)
    route: [
      // Route 1: Starts 2km away, approaches all traffic lights (will trigger 1km alerts)
      { lat: 12.9500, lng: 77.5800 }, // Start: ~2km from MG Road Signal
      { lat: 12.9520, lng: 77.5820 }, // Moving closer (1.8km away)
      { lat: 12.9540, lng: 77.5840 }, // Getting closer (1.6km away)
      { lat: 12.9560, lng: 77.5860 }, // Even closer (1.4km away)
      { lat: 12.9580, lng: 77.5880 }, // Within 1.2km - getting close
      { lat: 12.9600, lng: 77.5900 }, // Within 1km - 🚨 ALERT SHOULD TRIGGER HERE!
      { lat: 12.9620, lng: 77.5920 }, // Getting closer (800m)
      { lat: 12.9640, lng: 77.5935 }, // Very close (500m)
      { lat: 12.9660, lng: 77.5941 }, // Almost there (300m)
      { lat: 12.9680, lng: 77.5943 }, // Nearly at signal (200m)
      { lat: 12.9700, lng: 77.5945 }, // Approaching (100m)
      { lat: 12.9716, lng: 77.5946 }, // 🚦 AT MG Road Signal (12.97160000, 77.59460000)
      { lat: 12.9718, lng: 77.5960 }, // Moving toward Brigade Road
      { lat: 12.9719, lng: 77.6000 }, // Halfway to Brigade Road
      { lat: 12.9719, lng: 77.6040 }, // Approaching Brigade Road
      { lat: 12.9719, lng: 77.6068 }, // 🚦 AT Brigade Road Signal (12.97190000, 77.60680000)
      { lat: 12.9710, lng: 77.6080 }, // Moving toward Residency Road
      { lat: 12.9703, lng: 77.6090 }, // Approaching Residency Road
      { lat: 12.9697, lng: 77.6099 }, // 🚦 AT Residency Road Signal (12.96970000, 77.60990000)
      { lat: 12.9690, lng: 77.6110 }, // Moving away from signals
      { lat: 12.9680, lng: 77.6120 }, // Further away (1.5km from nearest signal)
      { lat: 12.9670, lng: 77.6130 }, // End: 2km away again
    ]
  },
  {
    vehicle_number: 'KA-01-EM-5678',
    currentPosition: { lat: 12.9900, lng: 77.6300 }, // Starting 2km away from traffic lights
    targetIndex: 0,
    interpolationProgress: 0,
    route: [
      // Route 2: Starts 2km north-east, approaches signals from different direction
      { lat: 12.9900, lng: 77.6300 }, // Start: ~2km from Residency Road Signal
      { lat: 12.9880, lng: 77.6280 }, // Moving closer (1.8km away)
      { lat: 12.9860, lng: 77.6260 }, // Getting closer (1.6km away)
      { lat: 12.9840, lng: 77.6240 }, // Even closer (1.4km away)
      { lat: 12.9820, lng: 77.6220 }, // Within 1.2km - getting close
      { lat: 12.9800, lng: 77.6200 }, // Within 1km - � ALERT SHOULD TRIGGER HERE!
      { lat: 12.9780, lng: 77.6180 }, // Getting closer (800m)
      { lat: 12.9760, lng: 77.6160 }, // Very close (500m)
      { lat: 12.9740, lng: 77.6140 }, // Almost there (300m)
      { lat: 12.9720, lng: 77.6120 }, // Nearly at signal (200m)
      { lat: 12.9705, lng: 77.6105 }, // Approaching (100m)
      { lat: 12.9697, lng: 77.6099 }, // 🚦 AT Residency Road Signal (12.96970000, 77.60990000)
      { lat: 12.9710, lng: 77.6080 }, // Moving toward Brigade Road
      { lat: 12.9715, lng: 77.6075 }, // Approaching Brigade Road
      { lat: 12.9719, lng: 77.6068 }, // 🚦 AT Brigade Road Signal (12.97190000, 77.60680000)
      { lat: 12.9718, lng: 77.6000 }, // Moving toward MG Road
      { lat: 12.9717, lng: 77.5970 }, // Approaching MG Road
      { lat: 12.9716, lng: 77.5946 }, // 🚦 AT MG Road Signal (12.97160000, 77.59460000)
      { lat: 12.9720, lng: 77.5920 }, // Moving away from signals
      { lat: 12.9730, lng: 77.5900 }, // Further away (1.5km from nearest signal)
      { lat: 12.9750, lng: 77.5850 }, // End: 2km away again
    ]
  }
];

// Traffic lights will be fetched from database - NO FALLBACK, REAL DATA ONLY
let TRAFFIC_LIGHTS = [];

// Helper function to calculate distance between two coordinates (in meters)
function calculateDistance(coord1, coord2) {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = coord1.lat * Math.PI/180;
  const φ2 = coord2.lat * Math.PI/180;
  const Δφ = (coord2.lat-coord1.lat) * Math.PI/180;
  const Δλ = (coord2.lng-coord1.lng) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // Distance in meters
}

// Helper function to interpolate between two coordinates
function interpolateCoordinates(start, end, progress) {
  return {
    lat: start.lat + (end.lat - start.lat) * progress,
    lng: start.lng + (end.lng - start.lng) * progress
  };
}

// Function to fetch traffic lights from database
async function fetchTrafficLights() {
  try {
    console.log('📡 Fetching traffic lights from database using service role key...');
    
    const response = await fetch(`${SUPABASE_URL}/rest/v1/traffic_lights`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
        'apikey': SERVICE_ROLE_KEY
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const trafficLights = await response.json();
    console.log(`✅ Successfully fetched ${trafficLights.length} traffic lights from database`);
    
    if (trafficLights.length === 0) {
      throw new Error('No traffic lights found in database table');
    }
    
    // Transform database format to our working format
    TRAFFIC_LIGHTS = trafficLights.map(light => ({
      id: light.id,
      esp32_id: light.esp32_id,
      name: light.name,
      lat: parseFloat(light.latitude),
      lng: parseFloat(light.longitude),
      proximity_radius: light.proximity_radius || 100,
      state: light.current_state || 'NORMAL',
      lastState: light.current_state || 'NORMAL'
    }));

    console.log('🚦 Real traffic lights loaded from database:');
    TRAFFIC_LIGHTS.forEach(light => {
      console.log(`   • ${light.name} (${light.esp32_id}) at ${light.lat}, ${light.lng} - State: ${light.state}`);
    });
    
    return TRAFFIC_LIGHTS;
  } catch (error) {
    console.error('❌ CRITICAL: Failed to fetch traffic lights from database:', error.message);
    console.error('❌ Cannot proceed without real traffic light data');
    console.error('❌ Please check:');
    console.error('   1. Internet connection');
    console.error('   2. Supabase service is running');
    console.error('   3. Traffic lights table exists and has data');
    console.error('   4. Environment variables are correct');
    process.exit(1);
  }
}

// Function to update traffic light state
async function updateTrafficLight(lightId, newState) {
  try {
    const url = `${SUPABASE_URL}/rest/v1/traffic_lights?id=eq.${lightId}`;
    const response = await fetch(url, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
        'apikey': SERVICE_ROLE_KEY,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        current_state: newState,
        last_update: new Date().toISOString()
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const result = await response.json();
    console.log(`🚦 Traffic light ${lightId} updated to ${newState}`);
    return result;
  } catch (error) {
    console.error(`❌ Failed to update traffic light ${lightId}: ${error.message}`);
    return null;
  }
}

// Function to check if ambulance is near any traffic light and update accordingly
function checkAndUpdateTrafficLights(ambulance) {
  const currentPos = ambulance.currentPosition;
  
  TRAFFIC_LIGHTS.forEach(light => {
    const PROXIMITY_THRESHOLD = 1000; // 1 kilometer = 1000 meters for emergency alert
    const distance = calculateDistance(currentPos, { lat: light.lat, lng: light.lng });
    
    // Check if ambulance is very close to traffic light (within 50m for exact passage)
    const EXACT_PASSAGE_THRESHOLD = 50;
    
    if (distance <= EXACT_PASSAGE_THRESHOLD) {
      console.log(`🎯 AMBULANCE PASSING THROUGH: ${ambulance.vehicle_number} is at ${light.name} (${distance.toFixed(1)}m away)`);
    }
    
    if (distance <= PROXIMITY_THRESHOLD) {
      if (light.state !== 'GREEN' && light.state !== 'EMERGENCY') {
        console.log(`🚨 EMERGENCY ALERT: Ambulance ${ambulance.vehicle_number} within 1km of ${light.name} (${distance.toFixed(0)}m away)`);
        updateTrafficLight(light.id, 'EMERGENCY');
        light.state = 'EMERGENCY'; // Update local state
      }
    } else if (distance > PROXIMITY_THRESHOLD && (light.state === 'GREEN' || light.state === 'EMERGENCY')) {
      // Reset to NORMAL when ambulance moves away from 1km radius
      console.log(`🔴 Ambulance ${ambulance.vehicle_number} moved away from ${light.name} (${distance.toFixed(0)}m), resetting to NORMAL`);
      updateTrafficLight(light.id, 'NORMAL');
      light.state = 'NORMAL'; // Update local state
    }
  });
}

// Enhanced function to move ambulance smoothly along route
function moveAmbulanceAlongRoute(ambulance) {
  const INTERPOLATION_SPEED = 0.08; // Faster movement (8% per step, was 2%)
  
  // If we've reached the end of the route, restart from beginning
  if (ambulance.targetIndex >= ambulance.route.length - 1 && ambulance.interpolationProgress >= 1) {
    ambulance.targetIndex = 0;
    ambulance.interpolationProgress = 0;
    ambulance.currentPosition = { ...ambulance.route[0] };
    console.log(`🔄 Ambulance ${ambulance.vehicle_number} completed route, restarting...`);
    return ambulance.currentPosition;
  }
  
  // Get current segment
  const currentWaypoint = ambulance.route[ambulance.targetIndex];
  const nextWaypoint = ambulance.route[ambulance.targetIndex + 1];
  
  if (!nextWaypoint) {
    return ambulance.currentPosition;
  }
  
  // Update interpolation progress
  ambulance.interpolationProgress += INTERPOLATION_SPEED;
  
  // If we've reached the target waypoint, move to next segment
  if (ambulance.interpolationProgress >= 1) {
    ambulance.targetIndex++;
    ambulance.interpolationProgress = 0;
    
    // If we've reached the end, set position to last waypoint
    if (ambulance.targetIndex >= ambulance.route.length - 1) {
      ambulance.currentPosition = { ...ambulance.route[ambulance.route.length - 1] };
      return ambulance.currentPosition;
    }
  }
  
  // Interpolate position between current and next waypoint
  const current = ambulance.route[ambulance.targetIndex];
  const next = ambulance.route[ambulance.targetIndex + 1];
  
  if (next) {
    ambulance.currentPosition = interpolateCoordinates(current, next, ambulance.interpolationProgress);
  }
  
  return ambulance.currentPosition;
}

// Function to update ambulance coordinates directly in Supabase database
async function updateAmbulanceInDatabase(ambulanceId, latitude, longitude, speed) {
  try {
    console.log(`📡 Updating ${ambulanceId} coordinates: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
    
    // First, try to update existing record by vehicle_number
    const updateResponse = await fetch(`${SUPABASE_URL}/rest/v1/ambulances?vehicle_number=eq.${ambulanceId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
        'apikey': SERVICE_ROLE_KEY,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        current_latitude: latitude,
        current_longitude: longitude,
        current_speed: Math.round(speed),
        status: 'active',
        last_update: new Date().toISOString()
      })
    });

    if (updateResponse.ok) {
      const updatedRecords = await updateResponse.json();
      
      if (updatedRecords && updatedRecords.length > 0) {
        console.log(`   ✅ Successfully updated ${ambulanceId} in database`);
        return { success: true };
      } else {
        console.log(`   ⚠️ No records updated for ${ambulanceId}, attempting insert...`);
      }
    } else {
      const errorText = await updateResponse.text();
      console.log(`   ⚠️ Update failed for ${ambulanceId}: ${errorText}`);
    }

    // If update failed or didn't affect any rows, try to insert new record
    const insertResponse = await fetch(`${SUPABASE_URL}/rest/v1/ambulances`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
        'apikey': SERVICE_ROLE_KEY,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        vehicle_number: ambulanceId,
        current_latitude: latitude,
        current_longitude: longitude,
        current_speed: Math.round(speed),
        status: 'active',
        last_update: new Date().toISOString()
      })
    });

    if (insertResponse.ok) {
      const insertedRecord = await insertResponse.json();
      console.log(`   ✅ Successfully inserted ${ambulanceId} into database`);
      return { success: true };
    } else {
      const errorText = await insertResponse.text();
      console.error(`   ❌ Insert failed for ${ambulanceId}: ${errorText}`);
      return { success: false, error: errorText };
    }
  } catch (error) {
    console.error(`   ❌ Database error for ${ambulanceId}: ${error.message}`);
    return { success: false, error: error.message };
  }
}

// Function to simulate movement for all ambulances
async function updateAllAmbulances() {
  console.log(`\n[${new Date().toLocaleTimeString()}] 🚑 Updating ambulance positions...`);
  
  for (const ambulance of AMBULANCES) {
    // Move ambulance to next position smoothly
    const currentPos = moveAmbulanceAlongRoute(ambulance);
    
    // Use exact coordinates for precise map visualization
    const lat = currentPos.lat;
    const lng = currentPos.lng;
    const speed = 45 + Math.random() * 20; // Random speed between 45-65 km/h (realistic ambulance speed)
    
    console.log(`\n🎯 Processing ${ambulance.vehicle_number}:`);
    console.log(`   📍 Current coordinates: ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    console.log(`   🎯 Target index: ${ambulance.targetIndex}/${ambulance.route.length - 1}, Progress: ${(ambulance.interpolationProgress * 100).toFixed(1)}%`);
    console.log(`   🚗 Speed: ${speed.toFixed(1)} km/h`);
    
    // Check traffic lights and update them if ambulance is nearby
    checkAndUpdateTrafficLights(ambulance);
    
    // Update database directly - use vehicle_number, not the UUID
    const result = await updateAmbulanceInDatabase(ambulance.vehicle_number, lat, lng, speed);
    
    if (result.success) {
      console.log(`   ✅ Database update successful for ${ambulance.vehicle_number}`);
    } else {
      console.error(`   ❌ Database update failed for ${ambulance.vehicle_number}: ${result.error}`);
    }

    // Also call the API route to trigger WebSocket broadcast and frontend alerts
    try {
      const apiUrl = 'http://localhost:3000/api/ambulance/update';
      const apiResponse = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          latitude: lat,
          longitude: lng,
          vehicle_number: ambulance.vehicle_number,
          speed: speed
        })
      });

      if (apiResponse.ok) {
        const responseData = await apiResponse.json();
        console.log(`   📡 API call successful for ${ambulance.vehicle_number} - Frontend alerts triggered`);
        if (responseData.nearby_lights && responseData.nearby_lights.length > 0) {
          console.log(`   🚨 FRONTEND ALERT: ${responseData.nearby_lights.length} traffic lights affected`);
        }
      } else {
        console.log(`   ⚠️ API call failed for ${ambulance.vehicle_number}: ${apiResponse.status}`);
      }
    } catch (apiError) {
      console.log(`   ⚠️ API call error for ${ambulance.vehicle_number}: ${apiError.message}`);
    }
  }
  
  console.log(`\n${'='.repeat(60)}`);
}

console.log('Emergency Traffic Control System - Enhanced Ambulance Simulator');
console.log('================================================================');
console.log('Features:');
console.log('• Smooth path interpolation for realistic movement');
console.log('• Automatic traffic light control when ambulances approach');
console.log('• Real-time coordinate updates to Supabase database');
console.log('• Dynamic traffic light data fetched from database');
console.log('');
console.log('Ambulances:', AMBULANCES.map(a => a.vehicle_number).join(', '));
console.log('');
console.log('🔗 Using environment variables from .env file');
console.log('');

// Initialize simulation
async function initializeSimulation() {
  console.log('🚀 Initializing simulation...');
  
  // First, initialize all traffic lights to normal/red state
  console.log('🔴 Setting all traffic lights to NORMAL/RED state...');
  try {
    const initResponse = await fetch('http://localhost:3000/api/traffic-lights', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'initialize_normal'
      })
    });

    if (initResponse.ok) {
      const initData = await initResponse.json();
      console.log(`   ✅ ${initData.updated_lights} traffic lights set to NORMAL/RED state`);
    } else {
      console.log('   ⚠️ Failed to initialize traffic lights, continuing...');
    }
  } catch (error) {
    console.log('   ⚠️ Error initializing traffic lights:', error.message);
  }
  
  // Then, fetch traffic lights from database (with fallback)
  await fetchTrafficLights();
  
  console.log(`✅ Simulation initialized with ${TRAFFIC_LIGHTS.length} traffic lights`);
  console.log('');
  console.log('🚦 TRAFFIC LIGHT LIFECYCLE:');
  console.log('   1. 🔴 Journey Start: All lights are RED (normal operation)');
  console.log('   2. 🟢 Within 1km: Light turns GREEN (emergency mode)');
  console.log('   3. 🔴 After passing: Light returns to NORMAL behavior');
  console.log('');
  console.log('Press Ctrl+C to stop\n');
  
  console.log('Starting ambulance GPS simulation...');
  
  // Initial update
  updateAllAmbulances();
  
  // Update every 1 second for faster, smoother movement visualization
  const simulationInterval = setInterval(updateAllAmbulances, 1000);
  
  process.on('SIGINT', () => {
    console.log('\n\nStopping simulation...');
    clearInterval(simulationInterval);
    process.exit(0);
  });
}

// Start the simulation
initializeSimulation().catch(error => {
  console.error('❌ Failed to initialize simulation:', error);
  process.exit(1);
});