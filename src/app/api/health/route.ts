import { NextRequest, NextResponse } from 'next/server'
import { createApiResponse, getServerSupabase } from '@/lib/api-auth'

export async function GET(request: NextRequest) {
  try {
    const supabase = await getServerSupabase()
    
    // Test database connection
    const { data, error } = await supabase
      .from('user_profiles')
      .select('count')
      .limit(1)

    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      database: error ? 'unhealthy' : 'healthy',
      version: '1.0.0'
    }

    if (error) {
      console.error('Health check database error:', error)
      return NextResponse.json(
        createApiResponse(false, health, 'Database connection failed'),
        { status: 503 }
      )
    }

    return NextResponse.json(
      createApiResponse(true, health, undefined, 'Service is healthy')
    )

  } catch (error: any) {
    console.error('Health check error:', error)
    return NextResponse.json(
      createApiResponse(false, {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error.message
      }, 'Health check failed'),
      { status: 503 }
    )
  }
}
