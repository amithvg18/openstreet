import { WebSocket } from 'ws';

interface SimulationPoint {
  latitude: number;
  longitude: number;
}

interface ApiResponse {
  success: boolean;
  affected_lights?: Array<{
    id: string;
    name: string;
    distance: number;
    command: string;
  }>;
  error?: string;
}

// Define types for global WebSocket server
declare global {
  var wss: {
    clients: Set<WebSocket>;
  } | undefined;
}

// Constants
const MOCK_ROUTE: SimulationPoint[] = [
  { latitude: 12.9715, longitude: 77.5940 }, // Start point
  { latitude: 12.9716, longitude: 77.5946 }, // Near TL-001
  { latitude: 12.9717, longitude: 77.6020 }, // Midpoint
  { latitude: 12.9719, longitude: 77.6068 }, // Near TL-002
  { latitude: 12.9697, longitude: 77.6099 }, // Near TL-003
  { latitude: 12.9695, longitude: 77.6105 }  // End point
];

const AMBULANCE_ID = 'amb-001';
const API_BASE_URL = 'http://localhost:3000';

// Helper function to send location updates and broadcast to WebSocket clients
async function sendLocationUpdate(currentPoint: SimulationPoint): Promise<void> {
  try {
    // Send HTTP update
    const response = await fetch(`${API_BASE_URL}/api/ambulance/update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ambulance_id: AMBULANCE_ID,
        latitude: currentPoint.latitude,
        longitude: currentPoint.longitude,
        speed: 40
      })
    });

    const data = await response.json() as ApiResponse;
    
    // Broadcast to WebSocket clients if server exists
    if (global.wss) {
      const message = JSON.stringify({
        type: 'ambulance_location',
        ambulance_id: AMBULANCE_ID,
        latitude: currentPoint.latitude,
        longitude: currentPoint.longitude,
        timestamp: new Date().toISOString()
      });

      global.wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(message);
        }
      });
    }

    // Log update
    console.log('\nLocation Update:', {
      time: new Date().toLocaleTimeString(),
      coordinates: `${currentPoint.latitude.toFixed(4)}, ${currentPoint.longitude.toFixed(4)}`,
      affected_lights: data.affected_lights || []
    });

  } catch (error) {
    console.error('Error sending location update:', error);
  }
}

// Main simulation function
async function runSimulation(): Promise<void> {
  console.log('Starting simulation...\n');
  
  for (const currentPoint of MOCK_ROUTE) {
    await sendLocationUpdate(currentPoint);
    await new Promise(resolve => setTimeout(resolve, 5000));
  }

  console.log('\nSimulation completed!');
}

// Run the simulation
runSimulation().catch(error => {
  console.error('Simulation failed:', error);
  process.exit(1);
});
