import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser, createApiResponse, getServerSupabase, validateRequired, sanitizeString } from '@/lib/api-auth'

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

    const { data: profile, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (error) {
      console.error('Profile fetch error:', error)
      return NextResponse.json(
        createApiResponse(false, null, 'Failed to fetch profile'),
        { status: 500 }
      )
    }

    return NextResponse.json(
      createApiResponse(true, profile, undefined, 'Profile retrieved successfully')
    )

  } catch (error: any) {
    console.error('Profile API error:', error)
    return NextResponse.json(
      createApiResponse(false, null, 'Internal server error'),
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request)
    
    if (!user) {
      return NextResponse.json(
        createApiResponse(false, null, 'Unauthorized'),
        { status: 401 }
      )
    }

    const body = await request.json()
    
    // Validate and sanitize input
    const updateData: any = {
      updated_at: new Date().toISOString()
    }

    // Optional fields with validation
    if (body.first_name !== undefined) {
      updateData.first_name = sanitizeString(body.first_name, 50) || null
    }
    if (body.last_name !== undefined) {
      updateData.last_name = sanitizeString(body.last_name, 50) || null
    }
    if (body.phone_number !== undefined) {
      updateData.phone_number = sanitizeString(body.phone_number, 20) || null
    }
    if (body.emergency_contact_name !== undefined) {
      updateData.emergency_contact_name = sanitizeString(body.emergency_contact_name, 100) || null
    }
    if (body.emergency_contact_phone !== undefined) {
      updateData.emergency_contact_phone = sanitizeString(body.emergency_contact_phone, 20) || null
    }
    
    // Date fields
    if (body.sobriety_date !== undefined) {
      if (body.sobriety_date && !isNaN(Date.parse(body.sobriety_date))) {
        updateData.sobriety_date = body.sobriety_date
      } else {
        updateData.sobriety_date = null
      }
    }
    if (body.treatment_start_date !== undefined) {
      if (body.treatment_start_date && !isNaN(Date.parse(body.treatment_start_date))) {
        updateData.treatment_start_date = body.treatment_start_date
      } else {
        updateData.treatment_start_date = null
      }
    }
    if (body.treatment_end_date !== undefined) {
      if (body.treatment_end_date && !isNaN(Date.parse(body.treatment_end_date))) {
        updateData.treatment_end_date = body.treatment_end_date
      } else {
        updateData.treatment_end_date = null
      }
    }

    const supabase = await getServerSupabase()

    const { data: profile, error } = await supabase
      .from('user_profiles')
      .update(updateData)
      .eq('id', user.id)
      .select()
      .single()

    if (error) {
      console.error('Profile update error:', error)
      return NextResponse.json(
        createApiResponse(false, null, 'Failed to update profile'),
        { status: 500 }
      )
    }

    return NextResponse.json(
      createApiResponse(true, profile, undefined, 'Profile updated successfully')
    )

  } catch (error: any) {
    console.error('Profile update API error:', error)
    return NextResponse.json(
      createApiResponse(false, null, 'Internal server error'),
      { status: 500 }
    )
  }
}
