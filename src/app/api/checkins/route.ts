import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser, createApiResponse, getServerSupabase, validateRequired, validateRating, sanitizeString, withRateLimit } from '@/lib/api-auth'
import { rateLimiters } from '@/lib/rate-limit'

async function handleGET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request)
    
    if (!user) {
      return NextResponse.json(
        createApiResponse(false, null, 'Unauthorized'),
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date') // Optional: specific date, defaults to today
    const type = searchParams.get('type') // Optional: 'am' or 'pm'

    const supabase = await getServerSupabase()

    let query = supabase
      .from('checkins')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    // Filter by date if provided
    if (date) {
      const startOfDay = new Date(date + 'T00:00:00.000Z').toISOString()
      const endOfDay = new Date(date + 'T23:59:59.999Z').toISOString()
      query = query.gte('created_at', startOfDay).lt('created_at', endOfDay)
    }

    // Filter by type if provided (filter in-memory to be resilient to column name differences)
    // We'll apply the type filter after fetching, using a fallback across possible column names.


    const { data: checkins, error } = await query

  // Apply type filter in-memory, supporting multiple possible column names
  const filtered = type ? (checkins || []).filter((c: any) => (c.check_in_type ?? c.checkin_type ?? c.type) === type) : checkins

    if (error) {
      console.error('Check-ins fetch error:', error)
      return NextResponse.json(
        createApiResponse(false, null, 'Failed to fetch check-ins'),
        { status: 500 }
      )
    }

    return NextResponse.json(
      createApiResponse(true, filtered, undefined, 'Check-ins retrieved successfully')
    )

  } catch (error: any) {
    console.error('Check-ins API error:', error)
    return NextResponse.json(
      createApiResponse(false, null, 'Internal server error'),
      { status: 500 }
    )
  }
}

async function handlePOST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request)
    
    if (!user) {
      return NextResponse.json(
        createApiResponse(false, null, 'Unauthorized'),
        { status: 401 }
      )
    }

    const body = await request.json()

    // Validate required fields
    const requiredFields = ['check_in_type', 'mental_rating', 'emotional_rating', 'physical_rating', 'social_rating', 'spiritual_rating', 'journal_entry']
    const validationError = validateRequired(body, requiredFields)
    
    if (validationError) {
      return NextResponse.json(
        createApiResponse(false, null, validationError),
        { status: 400 }
      )
    }

    // Validate check-in type
    if (!['am', 'pm'].includes(body.check_in_type)) {
      return NextResponse.json(
        createApiResponse(false, null, 'Invalid check-in type. Must be "am" or "pm"'),
        { status: 400 }
      )
    }

    // Validate ratings
    const ratings = ['mental_rating', 'emotional_rating', 'physical_rating', 'social_rating', 'spiritual_rating']
    for (const rating of ratings) {
      if (!validateRating(body[rating])) {
        return NextResponse.json(
          createApiResponse(false, null, `Invalid ${rating}. Must be a number between 1 and 10`),
          { status: 400 }
        )
      }
    }

    const supabase = await getServerSupabase()

    // Check for existing check-in today
    const today = new Date().toISOString().split('T')[0]
    const startOfDay = new Date(today + 'T00:00:00.000Z').toISOString()
    const endOfDay = new Date(today + 'T23:59:59.999Z').toISOString()

    const { data: todaysCheckins, error: todaysCheckinsError } = await supabase
      .from('checkins')
      .select('*')
      .eq('user_id', user.id)
      .gte('created_at', startOfDay)
      .lt('created_at', endOfDay)

  const existingCheckin = (todaysCheckins || []).find((c: any) => (c.check_in_type ?? c.checkin_type ?? c.type) === body.check_in_type)

    // Prepare check-in data
    const checkinData = {
      user_id: user.id,
      type: body.check_in_type, // DB column is 'type', not 'check_in_type'
      mental_rating: body.mental_rating,
      mental_note: sanitizeString(body.mental_note, 500) || null,
      emotional_rating: body.emotional_rating,
      emotional_note: sanitizeString(body.emotional_note, 500) || null,
      physical_rating: body.physical_rating,
      physical_note: sanitizeString(body.physical_note, 500) || null,
      social_rating: body.social_rating,
      social_note: sanitizeString(body.social_note, 500) || null,
      spiritual_rating: body.spiritual_rating,
      spiritual_note: sanitizeString(body.spiritual_note, 500) || null,
      journal_entry: (() => {
        let journal = sanitizeString(body.journal_entry, 2000) || ''
        // Append gratitude and learning to journal as workaround for schema cache issue
        if (body.gratitude) journal += `\n\nGratitude: ${sanitizeString(body.gratitude, 1000)}`
        if (body.learning) journal += `\n\nLearning: ${sanitizeString(body.learning, 1000)}`
        return journal || 'Daily check-in summary'
      })(),
      // gratitude: sanitizeString(body.gratitude, 1000) || null, // Temporarily disabled due to schema cache
      // learning: sanitizeString(body.learning, 1000) || null,   // Temporarily disabled due to schema cache
      is_private: Boolean(body.is_private),
      updated_at: new Date().toISOString()
    }

    let checkin, error

    if (existingCheckin) {
      // Update existing check-in
      const result = await supabase
        .from('checkins')
        .update(checkinData)
        .eq('id', existingCheckin.id)
        .select()
        .single()
      checkin = result.data
      error = result.error
    } else {
      // Create new check-in
      const result = await supabase
        .from('checkins')
        .insert(checkinData)
        .select()
        .single()
      checkin = result.data
      error = result.error
    }

    if (error) {
      console.error('Check-in save error:', error)
      const errorMessage = `Failed to save check-in${error.message ? `: ${error.message}` : ''}${error.details ? ` — ${error.details}` : ''}`
      return NextResponse.json(
        createApiResponse(false, null, errorMessage),
        { status: 500 }
      )
    }

    const action = existingCheckin ? 'updated' : 'created'
    return NextResponse.json(
      createApiResponse(true, checkin, undefined, `Check-in ${action} successfully`),
      { status: existingCheckin ? 200 : 201 }
    )

  } catch (error: any) {
    console.error('Check-in creation API error:', error)
    return NextResponse.json(
      createApiResponse(false, null, 'Internal server error'),
      { status: 500 }
    )
  }
}

// Export rate-limited handlers
export const GET = withRateLimit(rateLimiters.general, handleGET)
export const POST = withRateLimit(rateLimiters.checkinCreate, handlePOST)
