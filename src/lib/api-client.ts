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
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || `HTTP error! status: ${response.status}`)
      }

      return data
    } catch (error: any) {
      console.error(`API request failed: ${endpoint}`, error)
      return {
        success: false,
        error: error.message || 'Network error occurred'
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
