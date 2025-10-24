import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase-server';

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    console.log('🚦 Fetching traffic lights from database...');
    
    const { data, error } = await supabaseServer
      .from('traffic_lights')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      console.error('❌ Database error fetching traffic lights:', error);
      return NextResponse.json(
        { 
          error: 'Failed to fetch traffic lights from database',
          details: error.message 
        },
        { status: 500 }
      );
    }

    if (!data || data.length === 0) {
      console.warn('⚠️ No traffic lights found in database');
      return NextResponse.json(
        { 
          error: 'No traffic lights found in database',
          details: 'The traffic_lights table is empty' 
        },
        { status: 404 }
      );
    }

    console.log(`✅ Successfully fetched ${data.length} traffic lights from database`);
    return NextResponse.json({ traffic_lights: data });

  } catch (error) {
    console.error('❌ Unexpected error fetching traffic lights:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// POST endpoint to initialize all traffic lights to normal state
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    if (action === 'initialize_normal') {
      console.log('🔴 Initializing all traffic lights to NORMAL/RED state...');
      
      // Update all traffic lights to NORMAL state
      const { data, error } = await supabaseServer
        .from('traffic_lights')
        .update({ 
          current_state: 'NORMAL',
          last_update: new Date().toISOString()
        })
        .neq('id', '00000000-0000-0000-0000-000000000000') // Update all rows
        .select();

      if (error) {
        console.error('❌ Error initializing traffic lights:', error);
        return NextResponse.json(
          { error: 'Failed to initialize traffic lights', details: error.message },
          { status: 500 }
        );
      }

      console.log(`✅ Initialized ${data?.length || 0} traffic lights to NORMAL state`);
      
      // Send ESP32 commands to set all lights to normal/red
      // Type declarations for global functions
      if (global.sendToESP32) {
        try {
          await global.sendToESP32('NORMAL:ESP32-001');
          await global.sendToESP32('NORMAL:ESP32-002'); 
          await global.sendToESP32('NORMAL:ESP32-003');
          console.log('📡 Sent NORMAL commands to all ESP32 devices');
        } catch (esp32Error) {
          console.error('Error sending ESP32 commands:', esp32Error);
        }
      }

      return NextResponse.json({
        success: true,
        message: 'All traffic lights initialized to NORMAL state',
        updated_lights: data?.length || 0
      });
    }

    return NextResponse.json(
      { error: 'Invalid action. Use action: "initialize_normal"' },
      { status: 400 }
    );

  } catch (error) {
    console.error('❌ Error in POST /api/traffic-lights:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

// Add global type declaration
declare global {
  var sendToESP32: ((command: string) => Promise<void>) | undefined;
}