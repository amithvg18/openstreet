// Supabase configuration
const SUPABASE_URL = 'https://your-project.supabase.co'; // Replace with your Supabase URL
const SUPABASE_ANON_KEY = 'your-anon-key'; // Replace with your Supabase anon key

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

// Supabase client functions
async function updateAmbulanceInDatabase(ambulanceId, latitude, longitude, speed) {
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/ambulances`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY,
        'Prefer': 'resolution=merge-duplicates'
      },
      body: JSON.stringify({
        id: ambulanceId,
        vehicle_number: ambulanceId,
        current_latitude: latitude,
        current_longitude: longitude,
        current_speed: speed,
        status: 'active',
        last_update: new Date().toISOString()
      })
    });

    if (response.ok) {
      console.log(`✅ Database updated for ${ambulanceId}: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
      return true;
    } else {
      const errorText = await response.text();
      console.error(`❌ Database update failed for ${ambulanceId}:`, errorText);
      return false;
    }
  } catch (error) {
    console.error(`❌ Database connection error for ${ambulanceId}:`, error.message);
    return false;
  }
}

const SERVER_URL = 'http://localhost:3000';

// Two test ambulances with different routes
const AMBULANCES = [
  {
    id: 'KA-01-EM-1234',
    step: 0,
    route: [
      { lat: 12.9715, lng: 77.5940 }, // Start point
      { lat: 12.9716, lng: 77.5946 }, // Near MG Road Signal (TL-001)
      { lat: 12.9717, lng: 77.6020 }, // Midpoint
      { lat: 12.9719, lng: 77.6068 }, // Near Brigade Road Signal (TL-002)
      { lat: 12.9697, lng: 77.6099 }, // Near Residency Road Signal (TL-003)
      { lat: 12.9695, lng: 77.6105 }  // End point
    ]
  },
  {
    id: 'KA-01-EM-5678',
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

console.log('Emergency Traffic Control System - Database Ambulance Simulator');
console.log('==============================================================');
console.log('This script updates ambulance coordinates directly in Supabase database');
console.log('Ambulances:', AMBULANCES.map(a => a.id).join(', '));
console.log('Press Ctrl+C to stop\n');

async function updateAllAmbulances() {
  console.log(`[${new Date().toLocaleTimeString()}] Updating ambulance positions...`);
  
  for (const ambulance of AMBULANCES) {
    const point = ambulance.route[ambulance.step % ambulance.route.length];
    const jitter = (Math.random() - 0.5) * 0.00005; // Small random movement
    
    const lat = point.lat + jitter;
    const lng = point.lng + jitter;
    const speed = 30 + Math.random() * 40; // Random speed between 30-70 km/h
    
    // Update database directly
    const success = await updateAmbulanceInDatabase(ambulance.id, lat, lng, speed);
    
    if (success) {
      console.log(`  🚑 ${ambulance.id}: ${lat.toFixed(6)}, ${lng.toFixed(6)} @ ${speed.toFixed(1)} km/h`);
    }
    
    // Move to next point in route
    ambulance.step++;
  }
  
  console.log(''); // Empty line for readability
}

console.log('Starting ambulance GPS simulation...');
console.log('Note: Make sure to update SUPABASE_URL and SUPABASE_ANON_KEY in the script');
console.log('');

// Initial update
updateAllAmbulances();

// Update every 3 seconds
const interval = setInterval(updateAllAmbulances, 3000);

process.on('SIGINT', () => {
  console.log('\n\nStopping simulation...');
  clearInterval(interval);
  process.exit(0);
});

// Different route for second ambulance (offset)
const routes2 = [
  { lat: 12.9720, lng: 77.5950 }, // Different start point
  { lat: 12.9725, lng: 77.5960 }, 
  { lat: 12.9730, lng: 77.6030 },
  { lat: 12.9735, lng: 77.6080 },
  { lat: 12.9700, lng: 77.6110 },
  { lat: 12.9698, lng: 77.6115 }
];

async function updateAmbulanceInDatabase(ambulanceId, lat, lng, speed) {
  try {
    const response = await fetch(`${SERVER_URL}/api/ambulance/database-update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ambulance_id: ambulanceId,
        current_latitude: lat,
        current_longitude: lng,
        current_speed: speed,
        status: 'active'
      })
    });

    const data = await response.json();
    return { success: response.ok, data };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function simulateAmbulance(ambulanceData, routeSet) {
  const { id, step } = ambulanceData;
  const route = routeSet[step % routeSet.length];
  const jitter = (Math.random() - 0.5) * 0.00008; // Slightly more jitter for variety
  
  const lat = route.lat + jitter;
  const lng = route.lng + jitter;
  const speed = 30 + Math.random() * 50; // 30-80 km/h

  const result = await updateAmbulanceInDatabase(id, lat, lng, speed);
  
  if (result.success) {
    console.log(`✓ [${new Date().toLocaleTimeString()}] ${id}: DB updated at ${lat.toFixed(6)}, ${lng.toFixed(6)} @ ${speed.toFixed(1)} km/h`);
  } else {
    console.error(`✗ [${new Date().toLocaleTimeString()}] ${id}: Failed to update database - ${result.error || 'Unknown error'}`);
  }

  // Update step for next iteration
  ambulanceData.step = step + 1;
}

async function runSimulation() {
  // Simulate both ambulances
  await Promise.all([
    simulateAmbulance(AMBULANCES[0], routes),
    simulateAmbulance(AMBULANCES[1], routes2)
  ]);
}

console.log('Starting database ambulance simulation...');
console.log(`Ambulances: ${AMBULANCES.map(a => a.id).join(', ')}`);
console.log(`Server: ${SERVER_URL}`);
console.log('Press Ctrl+C to stop\n');

// Initial run
runSimulation();

// Run every 3 seconds
const interval = setInterval(runSimulation, 3000);

process.on('SIGINT', () => {
  console.log('\n\nStopping simulation...');
  clearInterval(interval);
  process.exit(0);
});
