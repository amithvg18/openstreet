import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase-server';
import { MOCK_TRAFFIC_LIGHTS } from '@/lib/mock-data';

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // For demo purposes, use mock data if database fails
    try {
      const { data, error } = await supabaseServer
        .from('traffic_lights')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Database error, using mock data:', error);
        throw error;
      }

      return NextResponse.json({ traffic_lights: data || [] });
    } catch (dbError) {
      // If database fails, return mock data
      console.log('Using mock traffic lights data');
      const mockData = MOCK_TRAFFIC_LIGHTS.map(light => ({
        id: light.id,
        name: light.name,
        latitude: light.latitude,
        longitude: light.longitude,
        esp32_id: light.esp32_id,
        current_state: light.current_state,
        proximity_radius: light.proximity_radius,
        created_at: new Date().toISOString()
      }));
      
      return NextResponse.json({ traffic_lights: mockData });
    }
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}