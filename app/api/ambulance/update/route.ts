import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase-server';
import { calculateDistance } from '@/lib/distance';

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

// Store ambulance journey states in memory (in production, use Redis or database)
const ambulanceJourneyStates = new Map<string, {
  previousLights: Set<string>; // Lights that were previously in 1km radius
  passedLights: Set<string>;   // Lights that ambulance has passed through
  emergencyLights: Set<string>; // Lights currently in emergency mode for this ambulance
}>();

// Check if ambulance is near any traffic lights (within proximity radius)
async function checkTrafficLightProximity(lat: number, lng: number) {
  try {
    // Fetch traffic lights from database
    const { data: trafficLights, error } = await supabaseServer
      .from('traffic_lights')
      .select('*');

    if (error) {
      console.error('Error fetching traffic lights:', error);
      return [];
    }

    if (!trafficLights || trafficLights.length === 0) {
      console.warn('No traffic lights found in database');
      return [];
    }

    // Check proximity to each traffic light (1km radius = 1000 meters)
    const proximityThreshold = 1000; // 1 kilometer
    const passedThreshold = 50; // 50 meters - consider passed through
    
    return trafficLights.map(light => {
      const distance = calculateDistance(
        { latitude: lat, longitude: lng },
        { latitude: parseFloat(light.latitude), longitude: parseFloat(light.longitude) }
      );
      
      return {
        ...light,
        distance,
        isWithin1km: distance <= proximityThreshold,
        hasPassed: distance <= passedThreshold
      };
    });
  } catch (error) {
    console.error('Error checking traffic light proximity:', error);
    return [];
  }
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

    // Initialize journey state if not exists
    if (!ambulanceJourneyStates.has(ambulanceId)) {
      ambulanceJourneyStates.set(ambulanceId, {
        previousLights: new Set(),
        passedLights: new Set(),
        emergencyLights: new Set()
      });
    }

    const journeyState = ambulanceJourneyStates.get(ambulanceId)!;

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

    // Check proximity to all traffic lights
    const lightStates = await checkTrafficLightProximity(
      parseFloat(latitude),
      parseFloat(longitude)
    );

    const currentNearbyLights = new Set(
      lightStates.filter(light => light.isWithin1km).map(light => light.id)
    );

    const currentPassedLights = lightStates.filter(light => light.hasPassed);

    console.log(`🚨 Ambulance ${vehicle_number} analysis:`);
    console.log(`- Within 1km of lights: ${Array.from(currentNearbyLights).join(', ')}`);
    console.log(`- Passed through lights: ${currentPassedLights.map(l => l.id).join(', ')}`);

    // Process traffic light state changes
    for (const light of lightStates) {
      const lightId = light.id;
      const wasNearby = journeyState.previousLights.has(lightId);
      const isNearby = light.isWithin1km;
      const hasPassed = light.hasPassed;
      const wasInEmergency = journeyState.emergencyLights.has(lightId);

      // SCENARIO 1: Entering 1km radius - Set to GREEN (Emergency)
      if (!wasNearby && isNearby && !journeyState.passedLights.has(lightId)) {
        console.log(`🟢 ENTERING 1km radius of ${light.name} - Setting to GREEN/EMERGENCY`);
        
        try {
          // Update traffic light state to EMERGENCY in database
          const { error: updateError } = await supabaseServer
            .from('traffic_lights')
            .update({ 
              current_state: 'EMERGENCY',
              last_update: new Date().toISOString()
            })
            .eq('id', lightId);

          if (updateError) {
            console.error(`Error updating traffic light ${light.esp32_id}:`, updateError);
          } else {
            console.log(`✅ Updated traffic light ${light.esp32_id} to EMERGENCY state`);
          }

          // Send ESP32 command
          const command = `GREEN:${light.esp32_id}`;
          if (global.sendToESP32) {
            await global.sendToESP32(command);
            console.log(`📡 Sent GREEN command to ESP32: ${command}`);
          }

          journeyState.emergencyLights.add(lightId);
        } catch (error) {
          console.error('Error setting traffic light to emergency:', error);
        }
      }

      // SCENARIO 2: Passed through traffic light - Return to NORMAL
      if (hasPassed && !journeyState.passedLights.has(lightId)) {
        console.log(`🔴 PASSED THROUGH ${light.name} - Returning to NORMAL behavior`);
        
        try {
          // Update traffic light state to NORMAL in database
          const { error: updateError } = await supabaseServer
            .from('traffic_lights')
            .update({ 
              current_state: 'NORMAL',
              last_update: new Date().toISOString()
            })
            .eq('id', lightId);

          if (updateError) {
            console.error(`Error updating traffic light ${light.esp32_id}:`, updateError);
          } else {
            console.log(`✅ Updated traffic light ${light.esp32_id} to NORMAL state`);
          }

          // Send ESP32 command to return to normal
          const command = `NORMAL:${light.esp32_id}`;
          if (global.sendToESP32) {
            await global.sendToESP32(command);
            console.log(`📡 Sent NORMAL command to ESP32: ${command}`);
          }

          journeyState.passedLights.add(lightId);
          journeyState.emergencyLights.delete(lightId);
        } catch (error) {
          console.error('Error returning traffic light to normal:', error);
        }
      }

      // SCENARIO 3: Exited 1km radius without passing through - Return to NORMAL
      if (wasNearby && !isNearby && !journeyState.passedLights.has(lightId) && wasInEmergency) {
        console.log(`🟡 EXITED 1km radius of ${light.name} without passing - Returning to NORMAL`);
        
        try {
          // Update traffic light state to NORMAL in database
          const { error: updateError } = await supabaseServer
            .from('traffic_lights')
            .update({ 
              current_state: 'NORMAL',
              last_update: new Date().toISOString()
            })
            .eq('id', lightId);

          if (updateError) {
            console.error(`Error updating traffic light ${light.esp32_id}:`, updateError);
          } else {
            console.log(`✅ Updated traffic light ${light.esp32_id} to NORMAL state`);
          }

          // Send ESP32 command to return to normal
          const command = `NORMAL:${light.esp32_id}`;
          if (global.sendToESP32) {
            await global.sendToESP32(command);
            console.log(`📡 Sent NORMAL command to ESP32: ${command}`);
          }

          journeyState.emergencyLights.delete(lightId);
        } catch (error) {
          console.error('Error returning traffic light to normal:', error);
        }
      }
    }

    // Update journey state
    journeyState.previousLights = currentNearbyLights;

    // Get currently affected lights for response
    const nearbyLights = lightStates.filter(light => light.isWithin1km);

    // Broadcast real-time update to all connected WebSocket clients
    const updateMessage = {
      type: 'ambulance_location_update',
      ambulance_id: ambulanceId,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      speed: speed ? parseFloat(speed) : null,
      status: 'active',
      timestamp: new Date().toISOString(),
      nearby_lights: nearbyLights.map(light => ({
        id: light.id,
        esp32_id: light.esp32_id,
        name: light.name,
        distance: light.distance,
        state: journeyState.emergencyLights.has(light.id) ? 'EMERGENCY' : 'NORMAL'
      })),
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
      nearby_lights: nearbyLights,
      journey_state: {
        lights_in_emergency: Array.from(journeyState.emergencyLights),
        lights_passed: Array.from(journeyState.passedLights)
      }
    });

  } catch (error) {
    console.error('GPS update error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}