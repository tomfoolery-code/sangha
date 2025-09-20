'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { apiClient } from '@/lib/api-client'

interface DashboardData {
  profile: any
  streaks: {
    sobriety_days: number
    login_streak: number
  }
  groups: any[]
  checkin_status: {
    am: {
      completed: boolean
      has_draft: boolean
      draft_step: number
    }
    pm: {
      completed: boolean
      has_draft: boolean
      draft_step: number
    }
  }
}

interface DashboardDataProps {
  children: (data: DashboardData | null, loading: boolean, error: string | null) => React.ReactNode
}

export function DashboardData({ children }: DashboardDataProps) {
  const { user } = useAuth()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    if (!user) return

    try {
      setLoading(true)
      setError(null)

      const response = await apiClient.getDashboardData()

      if (response.success && response.data) {
        setData(response.data)
      } else {
        setError(response.error || 'Failed to fetch dashboard data')
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (user) {
      fetchData()
    }
  }, [user, fetchData])

  return <>{children(data, loading, error)}</>
}

// Hook version for easier usage
export function useDashboardData() {
  const { user } = useAuth()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    if (!user) return

    try {
      setLoading(true)
      setError(null)

      const response = await apiClient.getDashboardData()

      if (response.success && response.data) {
        setData(response.data)
      } else {
        setError(response.error || 'Failed to fetch dashboard data')
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (user) {
      fetchData()
    }
  }, [user, fetchData])

  return { data, loading, error, refetch: fetchData }
}
