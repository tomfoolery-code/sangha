import { ApiResponse } from './api-auth'

class ApiClient {
  private baseUrl: string

  constructor() {
    this.baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}/api${endpoint}`
    
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    }

    try {
      const response = await fetch(url, config)

      // Attempt to parse JSON, but guard against HTML or empty bodies
      let data: any = null
      const contentType = response.headers.get('content-type') || ''
      if (contentType.includes('application/json')) {
        try {
          data = await response.json()
        } catch {
          data = null
        }
      }

      if (!response.ok) {
        // Handle rate limit gracefully
        if (response.status === 429) {
          const retryAfter = response.headers.get('Retry-After')
          const msg = (data && data.error) || 'Rate limit exceeded'
          return {
            success: false,
            error: `${msg}. Please wait ${retryAfter ? `${retryAfter}s` : 'a moment'} and try again.`,
          }
        }

        // Return normalized error shape instead of throwing
        return {
          success: false,
          error: (data && data.error) || `HTTP error! status: ${response.status}`,
        }
      }

      // For successful responses, return parsed data or a default shape
      return (data ?? { success: true })
    } catch (error: any) {
      console.error(`API request failed: ${endpoint}`, error)
      return {
        success: false,
        error: error?.message || 'Network error occurred',
      }
    }
  }

  // Dashboard API
  async getDashboardData(): Promise<ApiResponse<any>> {
    return this.request('/dashboard')
  }

  // Profile API
  async getProfile(): Promise<ApiResponse<any>> {
    return this.request('/auth/profile')
  }

  async updateProfile(data: any): Promise<ApiResponse<any>> {
    return this.request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(data)
    })
  }

  // Onboarding API
  async completeOnboarding(data: any): Promise<ApiResponse<any>> {
    return this.request('/auth/onboarding', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  }

  // Check-ins API
  async getCheckins(params?: { date?: string; type?: 'am' | 'pm' }): Promise<ApiResponse<any>> {
    const searchParams = new URLSearchParams()
    if (params?.date) searchParams.append('date', params.date)
    if (params?.type) searchParams.append('type', params.type)
    
    const query = searchParams.toString()
    return this.request(`/checkins${query ? `?${query}` : ''}`)
  }

  async createCheckin(data: any): Promise<ApiResponse<any>> {
    return this.request('/checkins', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  }

  async getCheckinStatus(date?: string): Promise<ApiResponse<any>> {
    const query = date ? `?date=${date}` : ''
    return this.request(`/checkins/status${query}`)
  }

  // Drafts API
  async getDrafts(params?: { date?: string; type?: 'am' | 'pm' }): Promise<ApiResponse<any>> {
    const searchParams = new URLSearchParams()
    if (params?.date) searchParams.append('date', params.date)
    if (params?.type) searchParams.append('type', params.type)
    
    const query = searchParams.toString()
    return this.request(`/checkins/drafts${query ? `?${query}` : ''}`)
  }

  async saveDraft(data: any): Promise<ApiResponse<any>> {
    return this.request('/checkins/drafts', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  }

  async deleteDraft(draftId: string): Promise<ApiResponse<any>> {
    return this.request(`/checkins/drafts?id=${draftId}`, {
      method: 'DELETE'
    })
  }

  // Streaks API
  async getStreaks(type?: string): Promise<ApiResponse<any>> {
    const query = type ? `?type=${type}` : ''
    return this.request(`/streaks${query}`)
  }

  // Health check
  async healthCheck(): Promise<ApiResponse<any>> {
    return this.request('/health')
  }
}

// Export singleton instance
export const apiClient = new ApiClient()

// Export types for convenience
export type { ApiResponse }
