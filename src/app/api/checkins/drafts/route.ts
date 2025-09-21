import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser, createApiResponse, getServerSupabase, validateRequired, validateRating, sanitizeString } from '@/lib/api-auth'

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
    const type = searchParams.get('type') // Optional: 'am' or 'pm'

    const supabase = await getServerSupabase()

    let query = supabase
      .from('check_in_drafts')
      .select('*')
      .eq('user_id', user.id)
      .eq('draft_date', date)

    if (type && (type === 'am' || type === 'pm')) {
      query = query.eq('check_in_type', type)
    }

    const { data: drafts, error } = await query

    if (error) {
      console.error('Drafts fetch error:', error)
      return NextResponse.json(
        createApiResponse(false, null, 'Failed to fetch drafts'),
        { status: 500 }
      )
    }

    return NextResponse.json(
      createApiResponse(true, drafts, undefined, 'Drafts retrieved successfully')
    )

  } catch (error: any) {
    console.error('Drafts API error:', error)
    return NextResponse.json(
      createApiResponse(false, null, 'Internal server error'),
      { status: 500 }
    )
  }
}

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

    // Validate required fields
    const requiredFields = ['check_in_type', 'current_step']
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

    // Validate current step
    if (typeof body.current_step !== 'number' || body.current_step < 1 || body.current_step > 6) {
      return NextResponse.json(
        createApiResponse(false, null, 'Invalid current_step. Must be a number between 1 and 6'),
        { status: 400 }
      )
    }

    const supabase = await getServerSupabase()
    const today = new Date().toISOString().split('T')[0]

    // Prepare draft data
    const draftData: any = {
      user_id: user.id,
      check_in_type: body.check_in_type,
      current_step: body.current_step,
      draft_date: today,
      updated_at: new Date().toISOString()
    }

    // Add optional fields with validation
    if (body.mental_rating !== undefined && validateRating(body.mental_rating)) {
      draftData.mental_rating = body.mental_rating
    }
    if (body.emotional_rating !== undefined && validateRating(body.emotional_rating)) {
      draftData.emotional_rating = body.emotional_rating
    }
    if (body.physical_rating !== undefined && validateRating(body.physical_rating)) {
      draftData.physical_rating = body.physical_rating
    }
    if (body.social_rating !== undefined && validateRating(body.social_rating)) {
      draftData.social_rating = body.social_rating
    }
    if (body.spiritual_rating !== undefined && validateRating(body.spiritual_rating)) {
      draftData.spiritual_rating = body.spiritual_rating
    }

    // Add notes
    if (body.mental_note !== undefined) {
      draftData.mental_note = sanitizeString(body.mental_note, 500) || null
    }
    if (body.emotional_note !== undefined) {
      draftData.emotional_note = sanitizeString(body.emotional_note, 500) || null
    }
    if (body.physical_note !== undefined) {
      draftData.physical_note = sanitizeString(body.physical_note, 500) || null
    }
    if (body.social_note !== undefined) {
      draftData.social_note = sanitizeString(body.social_note, 500) || null
    }
    if (body.spiritual_note !== undefined) {
      draftData.spiritual_note = sanitizeString(body.spiritual_note, 500) || null
    }
    if (body.journal_entry !== undefined) {
      draftData.journal_entry = sanitizeString(body.journal_entry, 2000) || null
    }
    if (body.shared_with_group !== undefined) {
      draftData.shared_with_group = Boolean(body.shared_with_group)
    }

    // Add gratitude and learning fields - temporarily disabled due to schema cache issue
    // TODO: Re-enable once Supabase schema cache is refreshed
    // if (body.gratitude !== undefined) {
    //   draftData.gratitude = sanitizeString(body.gratitude, 1000) || null
    // }
    // if (body.learning !== undefined) {
    //   draftData.learning = sanitizeString(body.learning, 1000) || null
    // }

    // Upsert draft (create or update)
    const { data: draft, error } = await supabase
      .from('check_in_drafts')
      .upsert(draftData, {
        onConflict: 'user_id,check_in_type,draft_date'
      })
      .select()
      .single()

    if (error) {
      console.error('Draft creation error:', error)
      return NextResponse.json(
        createApiResponse(false, null, 'Failed to save draft'),
        { status: 500 }
      )
    }

    return NextResponse.json(
      createApiResponse(true, draft, undefined, 'Draft saved successfully'),
      { status: 201 }
    )

  } catch (error: any) {
    console.error('Draft creation API error:', error)
    return NextResponse.json(
      createApiResponse(false, null, 'Internal server error'),
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request)
    
    if (!user) {
      return NextResponse.json(
        createApiResponse(false, null, 'Unauthorized'),
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const draftId = searchParams.get('id')
    
    if (!draftId) {
      return NextResponse.json(
        createApiResponse(false, null, 'Draft ID is required'),
        { status: 400 }
      )
    }

    const supabase = await getServerSupabase()

    const { error } = await supabase
      .from('check_in_drafts')
      .delete()
      .eq('id', draftId)
      .eq('user_id', user.id) // Ensure user can only delete their own drafts

    if (error) {
      console.error('Draft deletion error:', error)
      return NextResponse.json(
        createApiResponse(false, null, 'Failed to delete draft'),
        { status: 500 }
      )
    }

    return NextResponse.json(
      createApiResponse(true, null, undefined, 'Draft deleted successfully')
    )

  } catch (error: any) {
    console.error('Draft deletion API error:', error)
    return NextResponse.json(
      createApiResponse(false, null, 'Internal server error'),
      { status: 500 }
    )
  }
}
