import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase-server';

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    console.log('🚑 Fetching ambulances from database...');
    
    const { data, error } = await supabaseServer
      .from('ambulances')
      .select('*')
      .order('last_update', { ascending: false });

    if (error) {
      console.error('❌ Database error fetching ambulances:', error);
      return NextResponse.json(
        { 
          error: 'Failed to fetch ambulances from database',
          details: error.message 
        },
        { status: 500 }
      );
    }

    // Return real database data (empty array if no ambulances exist)
    const ambulances = data || [];
    console.log(`✅ Successfully fetched ${ambulances.length} ambulances from database`);
    
    return NextResponse.json({ ambulances });

  } catch (error) {
    console.error('❌ Unexpected error fetching ambulances:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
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
