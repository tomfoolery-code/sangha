import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser, createApiResponse, getServerSupabase } from '@/lib/api-auth'

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request)
    
    if (!user) {
      return NextResponse.json(
        createApiResponse(false, null, 'Unauthorized'),
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') // Optional: filter by streak type

    const supabase = await getServerSupabase()

    let query = supabase
      .from('streaks')
      .select('*')
      .eq('user_id', user.id)
      .order('type')

    if (type) {
      query = query.eq('type', type)
    }

    const { data: streaks, error } = await query

    if (error) {
      console.error('Streaks fetch error:', error)
      return NextResponse.json(
        createApiResponse(false, null, 'Failed to fetch streaks'),
        { status: 500 }
      )
    }

    // Format response for easier consumption
    const formattedStreaks = {
      sobriety: streaks.find(s => s.type === 'sobriety') || null,
      login: streaks.find(s => s.type === 'login') || null,
      all: streaks
    }

    return NextResponse.json(
      createApiResponse(true, formattedStreaks, undefined, 'Streaks retrieved successfully')
    )

  } catch (error: any) {
    console.error('Streaks API error:', error)
    return NextResponse.json(
      createApiResponse(false, null, 'Internal server error'),
      { status: 500 }
    )
  }
}
