import { useState, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { apiClient } from '@/lib/api-client'

interface CheckinData {
  check_in_type: 'am' | 'pm'
  mental_rating: number
  mental_note?: string
  emotional_rating: number
  emotional_note?: string
  physical_rating: number
  physical_note?: string
  social_rating: number
  social_note?: string
  spiritual_rating: number
  spiritual_note?: string
  journal_entry: string
  is_private?: boolean
}

interface DraftData extends CheckinData {
  current_step: number
}

export function useCheckins() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const getCheckinStatus = useCallback(async (date?: string) => {
    if (!user) return null

    try {
      setError(null)
      const response = await apiClient.getCheckinStatus(date)
      
      if (response.success) {
        return response.data
      } else {
        setError(response.error || 'Failed to fetch check-in status')
        return null
      }
    } catch (err: any) {
      setError(err.message)
      return null
    }
  }, [user])

  const createCheckin = useCallback(async (data: CheckinData) => {
    if (!user) return null

    try {
      setLoading(true)
      setError(null)
      
      const response = await apiClient.createCheckin(data)
      
      if (response.success) {
        return response.data
      } else {
        setError(response.error || 'Failed to create check-in')
        return null
      }
    } catch (err: any) {
      setError(err.message)
      return null
    } finally {
      setLoading(false)
    }
  }, [user])

  const getDrafts = useCallback(async (params?: { date?: string; type?: 'am' | 'pm' }) => {
    if (!user) return null

    try {
      setError(null)
      const response = await apiClient.getDrafts(params)
      
      if (response.success) {
        return response.data
      } else {
        setError(response.error || 'Failed to fetch drafts')
        return null
      }
    } catch (err: any) {
      setError(err.message)
      return null
    }
  }, [user])

  const saveDraft = useCallback(async (data: DraftData) => {
    if (!user) return null

    try {
      setError(null)
      const response = await apiClient.saveDraft(data)
      
      if (response.success) {
        return response.data
      } else {
        setError(response.error || 'Failed to save draft')
        return null
      }
    } catch (err: any) {
      setError(err.message)
      return null
    }
  }, [user])

  const deleteDraft = useCallback(async (draftId: string) => {
    if (!user) return false

    try {
      setError(null)
      const response = await apiClient.deleteDraft(draftId)
      
      if (response.success) {
        return true
      } else {
        setError(response.error || 'Failed to delete draft')
        return false
      }
    } catch (err: any) {
      setError(err.message)
      return false
    }
  }, [user])

  return {
    loading,
    error,
    getCheckinStatus,
    createCheckin,
    getDrafts,
    saveDraft,
    deleteDraft
  }
}
