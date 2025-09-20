import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser, createApiResponse, getServerSupabase, sanitizeString } from '@/lib/api-auth'

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request)
    
    if (!user) {
      return NextResponse.json(
        createApiResponse(false, null, 'Unauthorized'),
        { status: 401 }
      )
    }

    const body = await request.json()
    const supabase = await getServerSupabase()

    // Start transaction-like operations
    try {
      // Update user profile with onboarding data
      const profileData = {
        id: user.id,
        email: user.email,
        first_name: sanitizeString(body.firstName, 50) || null,
        last_name: sanitizeString(body.lastName, 50) || null,
        sobriety_date: body.sobrietyDate || null,
        treatment_start_date: body.treatmentStartDate || null,
        treatment_end_date: body.treatmentEndDate || null,
        emergency_contact_name: sanitizeString(body.emergencyContactName, 100) || null,
        emergency_contact_phone: sanitizeString(body.emergencyContactPhone, 20) || null,
        phone_number: sanitizeString(body.phoneNumber, 20) || null,
        onboarding_completed: true,
        last_login: new Date().toISOString(),
        is_online: true,
        updated_at: new Date().toISOString(),
      }

      const { error: profileError } = await supabase
        .from('user_profiles')
        .upsert(profileData)

      if (profileError) {
        throw new Error(`Profile creation failed: ${profileError.message}`)
      }

      // Initialize sobriety streak if sobriety date is provided
      if (body.sobrietyDate) {
        const sobrietyDate = new Date(body.sobrietyDate)
        const daysSober = Math.max(0, Math.floor((Date.now() - sobrietyDate.getTime()) / (1000 * 60 * 60 * 24)))

        const { error: streakError } = await supabase
          .from('streaks')
          .upsert({
            user_id: user.id,
            type: 'sobriety',
            current_count: daysSober,
            best_count: daysSober,
            last_activity_date: new Date().toISOString().split('T')[0],
            start_date: body.sobrietyDate,
          })

        if (streakError) {
          console.warn('Failed to create sobriety streak:', streakError)
          // Don't fail the whole operation for streak creation
        }
      }

      // Initialize login streak
      const { error: loginStreakError } = await supabase
        .from('streaks')
        .upsert({
          user_id: user.id,
          type: 'login',
          current_count: 1,
          best_count: 1,
          last_activity_date: new Date().toISOString().split('T')[0],
        })

      if (loginStreakError) {
        console.warn('Failed to create login streak:', loginStreakError)
        // Don't fail the whole operation for streak creation
      }

      return NextResponse.json(
        createApiResponse(true, { onboarding_completed: true }, undefined, 'Onboarding completed successfully')
      )

    } catch (error: any) {
      console.error('Onboarding transaction error:', error)
      return NextResponse.json(
        createApiResponse(false, null, error.message || 'Failed to complete onboarding'),
        { status: 500 }
      )
    }

  } catch (error: any) {
    console.error('Onboarding API error:', error)
    return NextResponse.json(
      createApiResponse(false, null, 'Internal server error'),
      { status: 500 }
    )
  }
}
