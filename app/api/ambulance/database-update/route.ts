import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase-server';

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { 
      ambulance_id, 
      current_latitude, 
      current_longitude, 
      current_speed, 
      status = 'active' 
    } = body;
    
    console.log('Database update request:', { 
      ambulance_id, 
      current_latitude, 
      current_longitude, 
      current_speed, 
      status 
    });

    if (!ambulance_id || current_latitude === undefined || current_longitude === undefined) {
      console.error('Missing required fields for database update');
      return NextResponse.json(
        { error: 'Missing required fields: ambulance_id, current_latitude, current_longitude' },
        { status: 400 }
      );
    }

    // Update or insert ambulance record directly in database
    try {
      const updateData = {
        id: ambulance_id,
        vehicle_number: ambulance_id,
        current_latitude: parseFloat(current_latitude),
        current_longitude: parseFloat(current_longitude),
        current_speed: current_speed ? parseFloat(current_speed) : null,
        status: status,
        last_update: new Date().toISOString()
      };
      
      console.log('Upserting ambulance data:', updateData);

      const { data, error } = await supabaseServer
        .from('ambulances')
        .upsert(updateData, {
          onConflict: 'id'
        })
        .select();

      if (error) {
        console.error('Database upsert error:', error);
        return NextResponse.json(
          { error: 'Database update failed', details: error.message },
          { status: 500 }
        );
      }

      console.log('Database updated successfully:', data);

      // Also broadcast the update via WebSocket if available
      try {
        if (global.broadcastToClients) {
          const wsMessage = {
            type: 'ambulance_database_update',
            ambulance_id: ambulance_id,
            latitude: parseFloat(current_latitude),
            longitude: parseFloat(current_longitude),
            speed: current_speed ? parseFloat(current_speed) : null,
            status: status,
            timestamp: new Date().toISOString()
          };
          
          await global.broadcastToClients(JSON.stringify(wsMessage));
          console.log('WebSocket broadcast sent:', wsMessage);
        }
      } catch (wsError) {
        console.error('WebSocket broadcast failed:', wsError);
        // Don't fail the request if WebSocket fails
      }

      return NextResponse.json({
        success: true,
        message: 'Ambulance coordinates updated in database',
        ambulance: data?.[0] || updateData
      });

    } catch (dbError) {
      console.error('Database operation failed:', dbError);
      return NextResponse.json(
        { error: 'Database connection error', details: dbError instanceof Error ? dbError.message : 'Unknown database error' },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('Database update request error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}