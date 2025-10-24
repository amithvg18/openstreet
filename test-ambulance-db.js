// Load environment variables from .env file
require('dotenv').config();

// Get Supabase configuration from environment variables
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Validate environment variables
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('❌ Missing environment variables!');
  console.error('Please make sure .env file contains:');
  console.error('- NEXT_PUBLIC_SUPABASE_URL');
  console.error('- NEXT_PUBLIC_SUPABASE_ANON_KEY');
  process.exit(1);
}

console.log('✅ Environment variables loaded successfully');
console.log(`📡 Supabase URL: ${SUPABASE_URL}`);
console.log(`🔑 Using anon key: ${SUPABASE_ANON_KEY.substring(0, 20)}...`);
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

// Two test ambulances with different routes
const AMBULANCES = [
  {
    vehicle_number: 'KA-01-EM-1234',
    step: 0,
    route: [
      { lat: 12.9715, lng: 77.5940 }, // Start point
      { lat: 12.9716, lng: 77.5946 }, // Near MG Road Signal
      { lat: 12.9717, lng: 77.6020 }, // Midpoint
      { lat: 12.9719, lng: 77.6068 }, // Near Brigade Road Signal
      { lat: 12.9697, lng: 77.6099 }, // Near Residency Road Signal
      { lat: 12.9695, lng: 77.6105 }  // End point
    ]
  },
  {
    vehicle_number: 'KA-01-EM-5678',
    step: 0,
    route: [
      { lat: 12.9800, lng: 77.6000 }, // Different start point
      { lat: 12.9790, lng: 77.6010 }, // Different route
      { lat: 12.9780, lng: 77.6020 },
      { lat: 12.9770, lng: 77.6030 },
      { lat: 12.9760, lng: 77.6040 },
      { lat: 12.9750, lng: 77.6050 }
    ]
  }
];

// Function to update ambulance coordinates directly in Supabase database
async function updateAmbulanceInDatabase(ambulanceId, latitude, longitude, speed) {
  try {
    console.log(`📡 Attempting to update ${ambulanceId} with coordinates: ${latitude}, ${longitude}`);
    
    // First, try to update existing record by vehicle_number
    const updateResponse = await fetch(`${SUPABASE_URL}/rest/v1/ambulances?vehicle_number=eq.${ambulanceId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY,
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
      console.log(`✅ Update response for ${ambulanceId}:`, updatedRecords);
      
      if (updatedRecords && updatedRecords.length > 0) {
        console.log(`✅ Successfully updated ${ambulanceId} in database`);
        return { success: true };
      } else {
        console.log(`⚠️ No records updated for ${ambulanceId}, record might not exist`);
      }
    } else {
      const errorText = await updateResponse.text();
      console.error(`❌ Update failed for ${ambulanceId}:`, errorText);
    }

    // If update failed or didn't affect any rows, try to insert new record
    console.log(`🔄 Attempting to insert new record for ${ambulanceId}`);
    const insertResponse = await fetch(`${SUPABASE_URL}/rest/v1/ambulances`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY,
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
      console.log(`✅ Insert response for ${ambulanceId}:`, insertedRecord);
      return { success: true };
    } else {
      const errorText = await insertResponse.text();
      console.error(`❌ Insert failed for ${ambulanceId}:`, errorText);
      return { success: false, error: errorText };
    }
  } catch (error) {
    console.error(`❌ Database error for ${ambulanceId}:`, error.message);
    return { success: false, error: error.message };
  }
}

// Function to simulate movement for all ambulances
async function updateAllAmbulances() {
  console.log(`\n[${new Date().toLocaleTimeString()}] 🚑 Updating ambulance positions...`);
  
  for (const ambulance of AMBULANCES) {
    const point = ambulance.route[ambulance.step % ambulance.route.length];
    const jitter = (Math.random() - 0.5) * 0.00005; // Small random movement
    
    const lat = point.lat + jitter;
    const lng = point.lng + jitter;
    const speed = 30 + Math.random() * 40; // Random speed between 30-70 km/h
    
    console.log(`\n🎯 Processing ${ambulance.vehicle_number}:`);
    console.log(`   📍 Target coordinates: ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    console.log(`   🚗 Speed: ${speed.toFixed(1)} km/h`);
    
    // Update database directly - use vehicle_number, not the UUID
    const result = await updateAmbulanceInDatabase(ambulance.vehicle_number, lat, lng, speed);
    
    if (result.success) {
      console.log(`   ✅ Database update successful for ${ambulance.vehicle_number}`);
    } else {
      console.error(`   ❌ Database update failed for ${ambulance.vehicle_number}: ${result.error}`);
    }
    
    // Move to next point in route
    ambulance.step++;
  }
  
  console.log(`\n${'='.repeat(60)}`);
}

console.log('Emergency Traffic Control System - Database Ambulance Simulator');
console.log('==============================================================');
console.log('This script updates ambulance coordinates directly in Supabase database');
console.log('Ambulances:', AMBULANCES.map(a => a.vehicle_number).join(', '));
console.log('');
console.log('🔗 Using environment variables from .env file');
console.log('');
console.log('Press Ctrl+C to stop\n');

// Start simulation
console.log('Starting ambulance GPS simulation...');

// Initial update
updateAllAmbulances();

// Update every 3 seconds
const simulationInterval = setInterval(updateAllAmbulances, 3000);

process.on('SIGINT', () => {
  console.log('\n\nStopping simulation...');
  clearInterval(simulationInterval);
  process.exit(0);
});