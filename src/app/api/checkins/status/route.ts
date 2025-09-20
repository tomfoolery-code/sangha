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
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0]

    const supabase = await getServerSupabase()

    // Get date range for the specified day
    const startOfDay = new Date(date + 'T00:00:00.000Z').toISOString()
    const endOfDay = new Date(date + 'T23:59:59.999Z').toISOString()

    // Fetch check-ins and drafts in parallel (select all to avoid column-name mismatches)
    const [checkinsResult, draftsResult] = await Promise.all([
      supabase
        .from('checkins')
        .select('*')
        .eq('user_id', user.id)
        .gte('created_at', startOfDay)
        .lt('created_at', endOfDay),

      supabase
        .from('check_in_drafts')
        .select('*')
        .eq('user_id', user.id)
        .eq('draft_date', date)
    ])

    const checkins = checkinsResult.data || []
    const drafts = draftsResult.data || []

    // Process status for AM and PM
    const getType = (r: any) => r?.check_in_type ?? r?.checkin_type ?? r?.type ?? null
    const amCheckin = checkins.find(c => getType(c) === 'am')
    const pmCheckin = checkins.find(c => getType(c) === 'pm')
    const amDraft = drafts.find(d => getType(d) === 'am')
    const pmDraft = drafts.find(d => getType(d) === 'pm')

    const status = {
      date,
      am: {
        completed: !!amCheckin,
        completed_at: amCheckin?.created_at || null,
        has_draft: !!amDraft,
        draft_step: amDraft?.current_step || 1,
        draft_updated_at: amDraft?.updated_at || null
      },
      pm: {
        completed: !!pmCheckin,
        completed_at: pmCheckin?.created_at || null,
        has_draft: !!pmDraft,
        draft_step: pmDraft?.current_step || 1,
        draft_updated_at: pmDraft?.updated_at || null
      }
    }

    return NextResponse.json(
      createApiResponse(true, status, undefined, 'Check-in status retrieved successfully')
    )

  } catch (error: any) {
    console.error('Check-in status API error:', error)
    return NextResponse.json(
      createApiResponse(false, null, 'Internal server error'),
      { status: 500 }
    )
  }
}
