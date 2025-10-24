import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase-server';

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Try to get from database first
    try {
      const { data, error } = await supabaseServer
        .from('ambulances')
        .select('*')
        .order('last_update', { ascending: false });

      if (error) {
        console.error('Database error, using mock data:', error);
        throw error;
      }

      // Always ensure our test ambulances exist for the simulation
      let ambulances = data || [];
      
      // Check if test ambulances exist
      const testAmbulance1Exists = ambulances.some(a => 
        a.vehicle_number === 'KA-01-EM-1234' || 
        a.id === 'KA-01-EM-1234'
      );
      
      const testAmbulance2Exists = ambulances.some(a => 
        a.vehicle_number === 'KA-01-EM-5678' || 
        a.id === 'KA-01-EM-5678'
      );
      
      if (!testAmbulance1Exists) {
        console.log('Adding test ambulance 1 for simulation');
        const testAmbulance1 = {
          id: 'KA-01-EM-1234',
          vehicle_number: 'KA-01-EM-1234',
          status: 'active',
          current_latitude: null,
          current_longitude: null,
          current_speed: null,
          last_update: new Date().toISOString(),
          created_at: new Date().toISOString()
        };
        ambulances.unshift(testAmbulance1);
      }
      
      if (!testAmbulance2Exists) {
        console.log('Adding test ambulance 2 for simulation');
        const testAmbulance2 = {
          id: 'KA-01-EM-5678',
          vehicle_number: 'KA-01-EM-5678',
          status: 'active',
          current_latitude: null,
          current_longitude: null,
          current_speed: null,
          last_update: new Date().toISOString(),
          created_at: new Date().toISOString()
        };
        ambulances.unshift(testAmbulance2);
      }

      return NextResponse.json({ ambulances });
    } catch (dbError) {
            // If database fails, return mock ambulance data
      console.log('Using mock ambulance data');
      const mockAmbulances = [
        {
          id: 'KA-01-EM-1234',
          vehicle_number: 'KA-01-EM-1234',
          status: 'active',
          current_latitude: null,
          current_longitude: null,
          current_speed: null,
          last_update: new Date().toISOString(),
          created_at: new Date().toISOString()
        },
        {
          id: 'KA-01-EM-5678',
          vehicle_number: 'KA-01-EM-5678',
          status: 'active',
          current_latitude: null,
          current_longitude: null,
          current_speed: null,
          last_update: new Date().toISOString(),
          created_at: new Date().toISOString()
        }
      ];
      
      return NextResponse.json({ ambulances: mockAmbulances });
    }
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { vehicle_number } = body;

    if (!vehicle_number) {
      return NextResponse.json(
        { error: 'Missing required field: vehicle_number' },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseServer
      .from('ambulances')
      .insert({
        vehicle_number,
        status: 'inactive'
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating ambulance:', error);
      return NextResponse.json(
        { error: 'Failed to create ambulance' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ambulance: data });
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
