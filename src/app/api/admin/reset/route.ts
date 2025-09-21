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

    // 1) Wipe (children first)
    const tables = [
      'checkins',
      'check_in_drafts',
      'streaks',
      'user_groups',
      'groups',
      'facilities',
    ]
    const wipeResults: any[] = []
    for (const t of tables) {
      const { error } = await supabase.from(t).delete().neq('id', '00000000-0000-0000-0000-000000000000')
      wipeResults.push({ table: t, ok: !error, error: error?.message })
      if (error) console.warn('Reset wipe table error', t, error)
    }

    // 2) Seed base data (robust to missing slug/unique constraints)
    const facilityName = 'Top of the World Ranch'
    let facility: any = null

    const { data: facilityRows, error: facilityFindErr } = await supabase
      .from('facilities')
      .select('*')
      .eq('name', facilityName)
      .limit(1)

    if (facilityFindErr) {
      return NextResponse.json(createApiResponse(false, { wipeResults }, `Facility lookup failed: ${facilityFindErr.message}`), { status: 500 })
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
        return NextResponse.json(createApiResponse(false, { wipeResults }, `Facility insert failed: ${facilityInsertErr.message}`), { status: 500 })
      }
      facility = insertedFacility
    }

    const groupName = 'Matterdaddies'

    const { data: groupRows, error: groupFindErr } = await supabase
      .from('groups')
      .select('*')
      .eq('name', groupName)
      .limit(1)

    if (groupFindErr) {
      return NextResponse.json(createApiResponse(false, { wipeResults, facility }, `Group lookup failed: ${groupFindErr.message}`), { status: 500 })
    }

    let group: any = groupRows?.[0] || null
    if (!group) {
      let insertedGroup: any = null
      let insertErr: any = null

      const { data: g1, error: e1 } = await supabase
        .from('groups')
        .insert({ name: groupName, facility_id: facility?.id ?? null })
        .select()
        .single()

      if (e1) {
        insertErr = e1
      } else {
        insertedGroup = g1
      }

      if (insertErr) {
        const msg = insertErr.message || ''
        if (msg.toLowerCase().includes('facility') || msg.toLowerCase().includes('column')) {
          const { data: g2, error: e2 } = await supabase
            .from('groups')
            .insert({ name: groupName })
            .select()
            .single()
          if (e2) {
            return NextResponse.json(createApiResponse(false, { wipeResults, facility }, `Group insert failed: ${e2.message}`), { status: 500 })
          }
          insertedGroup = g2
        } else {
          return NextResponse.json(createApiResponse(false, { wipeResults, facility }, `Group insert failed: ${insertErr.message}`), { status: 500 })
        }
      }

      group = insertedGroup
    }

    return NextResponse.json(createApiResponse(true, { wipeResults, facility, group }, undefined, 'Database reset to baseline'))
  } catch (err: any) {
    console.error('Admin reset error:', err)
    return NextResponse.json(createApiResponse(false, null, err?.message || 'Internal server error'), { status: 500 })
  }
}

