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

    const supabase = await getServerSupabase()

    // Fetch all dashboard data in parallel
    const [profileResult, streaksResult, groupsResult, checkinsResult, draftsResult] = await Promise.all([
      // User profile
      supabase
        .from('user_profiles')
        .select('id, email, first_name, last_name, last_login, created_at, onboarding_completed')
        .eq('id', user.id)
        .single(),
      
      // User streaks
      supabase
        .from('streaks')
        .select('type, current_count')
        .eq('user_id', user.id),
      
      // User groups
      supabase
        .from('user_groups')
        .select(`
          groups (
            name,
            member_count
          )
        `)
        .eq('user_id', user.id),
      
      // Today's check-ins
      (() => {
        const today = new Date().toISOString().split('T')[0]

        return supabase
          .from('checkins')
          .select('*')
          .eq('user_id', user.id)
          .eq('checkin_date', today)
      })(),
      
      // Today's drafts
      (() => {
        const today = new Date().toISOString().split('T')[0]
        
        return supabase
          .from('check_in_drafts')
          .select('*')
          .eq('user_id', user.id)
          .eq('draft_date', today)
      })()
    ])

    // Process results
    const profile = profileResult.data
    const streaks = streaksResult.data || []
    const groups = groupsResult.data || []
    const checkins = checkinsResult.data || []
    const drafts = draftsResult.data || []

    // Process streaks
    const sobrietyStreak = streaks.find(s => s.type === 'sobriety')
    const loginStreak = streaks.find(s => s.type === 'login')

    // Process check-in status
    // checkins table uses 'type' column, check_in_drafts table uses 'check_in_type' column
    const amCompleted = checkins.find(c => c.type === 'am')
    const pmCompleted = checkins.find(c => c.type === 'pm')
    const amDraft = drafts.find(d => d.check_in_type === 'am')
    const pmDraft = drafts.find(d => d.check_in_type === 'pm')

    const dashboardData = {
      profile,
      streaks: {
        sobriety_days: sobrietyStreak?.current_count || 0,
        login_streak: loginStreak?.current_count || 0
      },
      groups: groups.map(g => g.groups).filter(Boolean),
      checkin_status: {
        am: {
          completed: !!amCompleted,
          has_draft: !!amDraft,
          draft_step: amDraft?.current_step || 1
        },
        pm: {
          completed: !!pmCompleted,
          has_draft: !!pmDraft,
          draft_step: pmDraft?.current_step || 1
        }
      }
    }

    return NextResponse.json(
      createApiResponse(true, dashboardData, undefined, 'Dashboard data retrieved successfully')
    )

  } catch (error: any) {
    console.error('Dashboard API error:', error)
    return NextResponse.json(
      createApiResponse(false, null, 'Internal server error'),
      { status: 500 }
    )
  }
}
