import { NextRequest, NextResponse } from 'next/server'
import { createApiResponse } from '@/lib/api-auth'
import { getServiceSupabase } from '@/lib/supabase-admin'

function isAllowed(request: NextRequest) {
  const token = request.headers.get('x-admin-token') || ''
  const envToken = process.env.ADMIN_API_TOKEN || ''
  const isDev = process.env.NODE_ENV !== 'production'
  return (envToken && token === envToken) || isDev
}

export async function POST(request: NextRequest) {
  try {
    if (!isAllowed(request)) {
      return NextResponse.json(
        createApiResponse(false, null, 'Forbidden: missing or invalid admin token'),
        { status: 403 }
      )
    }

    const supabase = getServiceSupabase()

    // Seed facility (name-based, no slug requirement)
    const facilityName = 'Top of the World Ranch'

    let facility: any = null
    const { data: facilityRows, error: facilityFindErr } = await supabase
      .from('facilities')
      .select('*')
      .eq('name', facilityName)
      .limit(1)

    if (facilityFindErr) {
      return NextResponse.json(createApiResponse(false, null, `Facility lookup failed: ${facilityFindErr.message}`), { status: 500 })
    }

    if (facilityRows && facilityRows.length > 0) {
      facility = facilityRows[0]
    } else {
      const { data: insertedFacility, error: facilityInsertErr } = await supabase
        .from('facilities')
        .insert({ name: facilityName })
        .select()
        .single()
      if (facilityInsertErr) {
        return NextResponse.json(createApiResponse(false, null, `Facility insert failed: ${facilityInsertErr.message}`), { status: 500 })
      }
      facility = insertedFacility
    }

    // Seed group tied to facility (fallback if facility_id/slug not present)
    const groupName = 'Matterdaddies'

    // Try find by name first
    const { data: groupRows, error: groupFindErr } = await supabase
      .from('groups')
      .select('*')
      .eq('name', groupName)
      .limit(1)

    if (groupFindErr) {
      return NextResponse.json(createApiResponse(false, null, `Group lookup failed: ${groupFindErr.message}`), { status: 500 })
    }

    let group: any = groupRows?.[0] || null
    if (!group) {
      // Attempt insert including facility_id
      let insertError: any = null
      let insertedGroup: any = null
      const { data: g1, error: e1 } = await supabase
        .from('groups')
        .insert({ name: groupName, facility_id: facility?.id ?? null })
        .select()
        .single()
      if (e1) {
        insertError = e1
      } else {
        insertedGroup = g1
      }

      // If insert failed due to missing column, retry without facility_id
      if (insertError) {
        const msg = insertError.message || ''
        if (msg.toLowerCase().includes('facility') || msg.toLowerCase().includes('column')) {
          const { data: g2, error: e2 } = await supabase
            .from('groups')
            .insert({ name: groupName })
            .select()
            .single()
          if (e2) {
            return NextResponse.json(createApiResponse(false, null, `Group insert failed: ${e2.message}`), { status: 500 })
          }
          insertedGroup = g2
        } else {
          return NextResponse.json(createApiResponse(false, null, `Group insert failed: ${insertError.message}`), { status: 500 })
        }
      }

      group = insertedGroup
    }

    return NextResponse.json(
      createApiResponse(true, { facility, group }, undefined, 'Seeded base data'),
    )
  } catch (err: any) {
    console.error('Admin seed error:', err)
    return NextResponse.json(createApiResponse(false, null, err?.message || 'Internal server error'), { status: 500 })
  }
}

