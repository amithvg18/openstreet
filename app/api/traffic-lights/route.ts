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