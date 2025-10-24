import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase-server';
import { websocketManager } from '@/lib/websocket-manager';

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { traffic_light_id, command, trigger_type = 'manual', ambulance_id = null, distance = null } = body;

    if (!traffic_light_id || !command) {
      return NextResponse.json(
        { error: 'Missing required fields: traffic_light_id, command' },
        { status: 400 }
      );
    }

    if (!['GREEN', 'NORMAL', 'RED', 'YELLOW'].includes(command)) {
      return NextResponse.json(
        { error: 'Invalid command. Must be GREEN, NORMAL, RED, or YELLOW' },
        { status: 400 }
      );
    }

    const { data: light, error: lightError } = await supabaseServer
      .from('traffic_lights')
      .select('*')
      .eq('id', traffic_light_id)
      .maybeSingle();

    if (lightError || !light) {
      return NextResponse.json(
        { error: 'Traffic light not found' },
        { status: 404 }
      );
    }

    const success = websocketManager.sendCommandToESP32(light.esp32_id, {
      command: command as 'GREEN' | 'NORMAL',
      traffic_light_id: light.id
    });

    if (!success) {
      return NextResponse.json(
        { error: 'ESP32 device not connected', connected: false },
        { status: 503 }
      );
    }

    // Log the control event
    const { error: logError } = await supabaseServer
      .from('control_events')
      .insert({
        traffic_light_id,
        ambulance_id,
        command,
        trigger_type,
        distance,
        timestamp: new Date().toISOString()
      });

    if (logError) {
      console.error('Error logging control event:', logError);
    }

    // Update traffic light state
    const { error: updateError } = await supabaseServer
      .from('traffic_lights')
      .update({ 
        current_state: command,
        last_trigger: trigger_type,
        last_ambulance_id: ambulance_id,
        last_command_time: new Date().toISOString()
      })
      .eq('id', traffic_light_id);

    if (updateError) {
      console.error('Error updating traffic light state:', updateError);
    }

    return NextResponse.json({
      success: true,
      traffic_light_id,
      command,
      esp32_id: light.esp32_id,
      trigger_type,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error processing override:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
