import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase-server';
import { calculateDistance } from '@/lib/distance';
import { MOCK_TRAFFIC_LIGHTS } from '@/lib/mock-data';

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

// Check if ambulance is near any traffic lights (within 200 meters)
function checkTrafficLightProximity(lat: number, lng: number) {
  const proximityThreshold = 200; // 200 meters
  
  return MOCK_TRAFFIC_LIGHTS.filter(light => {
    const distance = calculateDistance(
      { latitude: lat, longitude: lng },
      { latitude: light.latitude, longitude: light.longitude }
    );
    return distance <= proximityThreshold;
  });
}

// Type declarations for global functions
declare global {
  var sendToESP32: ((command: string) => Promise<void>) | undefined;
  var broadcastToClients: ((message: string) => Promise<void>) | undefined;
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type');
    console.log('Content-Type:', contentType);
    
    const body = await request.json();
    console.log('Raw request body:', JSON.stringify(body, null, 2));
    
    const { latitude, longitude, vehicle_number, speed } = body;
    
    console.log('Extracted fields:', { 
      latitude: latitude, 
      longitude: longitude, 
      vehicle_number: vehicle_number, 
      speed: speed 
    });

    if (!latitude || !longitude || !vehicle_number) {
      console.error('Missing required fields:', { 
        latitude: !!latitude, 
        longitude: !!longitude, 
        vehicle_number: !!vehicle_number 
      });
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // For test ambulance, use specific ID
    const ambulanceId = vehicle_number === 'KA-01-EM-1234' ? 'test-amb-001' : vehicle_number;

    // Prepare ambulance data for WebSocket broadcast
    const ambulanceData = {
      id: ambulanceId,
      vehicle_number,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      speed: speed ? parseFloat(speed) : null,
      status: 'active',
      timestamp: new Date().toISOString()
    };

    // Check proximity to traffic lights
    const nearbyLights = checkTrafficLightProximity(
      parseFloat(latitude),
      parseFloat(longitude)
    );

    if (nearbyLights.length > 0) {
      console.log(`Ambulance ${vehicle_number} is near ${nearbyLights.length} traffic light(s)`);
      
      // Send green signal commands to nearby lights
      for (const light of nearbyLights) {
        try {
          const command = `GREEN:${light.id}`;
          if (global.sendToESP32) {
            await global.sendToESP32(command);
            console.log(`Sent command to ESP32: ${command}`);
          } else {
            console.log(`Would send command to ESP32: ${command} (ESP32 not connected)`);
          }
        } catch (error) {
          console.error('Error sending ESP32 command:', error);
        }
      }
    }

    // Broadcast real-time update to all connected WebSocket clients
    const updateMessage = {
      type: 'ambulance_location_update',
      ambulance_id: ambulanceId,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      speed: speed ? parseFloat(speed) : null,
      status: 'active',
      timestamp: new Date().toISOString(),
      data: ambulanceData
    };
    
    console.log('Broadcasting ambulance update:', updateMessage);
    
    try {
      if (global.broadcastToClients) {
        await global.broadcastToClients(JSON.stringify(updateMessage));
      } else {
        console.log('Would broadcast to clients:', updateMessage, '(WebSocket server not available)');
      }
    } catch (error) {
      console.error('Error broadcasting to clients:', error);
    }

    // Try to update database
    try {
      const updateData = {
        id: ambulanceId,
        vehicle_number,
        current_latitude: parseFloat(latitude),
        current_longitude: parseFloat(longitude),
        current_speed: speed ? parseFloat(speed) : null,
        status: 'active',
        last_update: new Date().toISOString()
      };
      
      console.log('Updating database with:', updateData);

      const { data, error } = await supabaseServer
        .from('ambulances')
        .upsert(updateData, {
          onConflict: 'id'
        })
        .select();

      if (error) {
        console.error('Database update error:', error);
        // Don't fail the request if database update fails
      } else {
        console.log('Database updated successfully for ambulance:', ambulanceId);
        console.log('Updated record:', data);
      }
    } catch (dbError) {
      console.error('Database connection error:', dbError);
      // Continue without database update
    }

    return NextResponse.json({
      success: true,
      message: 'Location updated successfully',
      ambulance: ambulanceData,
      nearby_lights: nearbyLights
    });

  } catch (error) {
    console.error('GPS update error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}