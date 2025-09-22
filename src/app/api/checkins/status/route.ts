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

    // Fetch check-ins and drafts in parallel using the correct date fields
    const [checkinsResult, draftsResult] = await Promise.all([
      supabase
        .from('checkins')
        .select('*')
        .eq('user_id', user.id)
        .eq('checkin_date', date),

      supabase
        .from('check_in_drafts')
        .select('*')
        .eq('user_id', user.id)
        .eq('draft_date', date)
    ])

    const checkins = checkinsResult.data || []
    const drafts = draftsResult.data || []

    // Process status for AM and PM
    // checkins table uses 'type' column, check_in_drafts table uses 'check_in_type' column
    const amCheckin = checkins.find(c => c.type === 'am')
    const pmCheckin = checkins.find(c => c.type === 'pm')
    const amDraft = drafts.find(d => d.check_in_type === 'am')
    const pmDraft = drafts.find(d => d.check_in_type === 'pm')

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
