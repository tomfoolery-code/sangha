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

    // Delete in dependency-safe order (children first)
    const tables = [
      'checkins',
      'check_in_drafts',
      'streaks',
      'user_groups',
      'groups',
      'facilities',
    ]

    const results: any[] = []
    for (const t of tables) {
      const { error } = await supabase.from(t).delete().neq('id', '00000000-0000-0000-0000-000000000000')
      if (error) {
        results.push({ table: t, ok: false, error: error.message })
      } else {
        results.push({ table: t, ok: true })
      }
    }

    const failed = results.filter(r => !r.ok)
    if (failed.length) {
      return NextResponse.json(
        createApiResponse(false, { results }, `Wipe completed with ${failed.length} error(s)`),
        { status: 207 }
      )
    }

    return NextResponse.json(createApiResponse(true, { results }, undefined, 'All app data wiped'))
  } catch (err: any) {
    console.error('Admin wipe error:', err)
    return NextResponse.json(createApiResponse(false, null, err?.message || 'Internal server error'), { status: 500 })
  }
}

