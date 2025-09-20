'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { apiClient } from '@/lib/api-client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, CheckCircle, XCircle } from 'lucide-react'

export default function AuthCallbackPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        // Get the authorization code from URL
        const code = new URLSearchParams(window.location.search).get('code')

        if (!code) {
          setError('No authorization code found. Please try signing up again.')
          return
        }

        // Exchange code for session
        const { data, error } = await supabase.auth.exchangeCodeForSession(code)

        if (error) {
          console.error('Auth callback error:', error)
          setError(error.message)
          return
        }

        if (data?.user) {
          setSuccess(true)

          // Check onboarding status and redirect accordingly
          const profileResponse = await apiClient.getProfile()

          // Small delay for better UX
          setTimeout(() => {
            if (profileResponse.success && profileResponse.data?.onboarding_completed) {
              router.push('/dashboard')
            } else {
              router.push('/onboarding')
            }
          }, 1000)
        } else {
          setError('Authentication failed. Please try again.')
        }
      } catch (err: any) {
        console.error('Auth callback error:', err)
        setError('An unexpected error occurred during authentication.')
      } finally {
        setLoading(false)
      }
    }

    handleAuthCallback()

    // Safety timeout
    const timeout = setTimeout(() => {
      setLoading(false)
      setError('Authentication is taking longer than expected. Please try refreshing the page.')
    }, 10000)

    return () => clearTimeout(timeout)
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-gray-900">
            {loading ? 'Confirming Account' : success ? 'Welcome to Sangha!' : 'Authentication Error'}
          </CardTitle>
          <CardDescription>
            {loading 
              ? 'Please wait while we confirm your account...'
              : success 
              ? 'Your account has been confirmed successfully'
              : 'There was an issue confirming your account'
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          {loading && (
            <div className="flex flex-col items-center space-y-4">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <p className="text-sm text-gray-600">Verifying your email confirmation...</p>
            </div>
          )}

          {success && (
            <div className="flex flex-col items-center space-y-4">
              <CheckCircle className="h-8 w-8 text-green-600" />
              <p className="text-sm text-gray-600">
                Redirecting you to complete your profile setup...
              </p>
            </div>
          )}

          {error && (
            <div className="flex flex-col items-center space-y-4">
              <XCircle className="h-8 w-8 text-red-600" />
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
              <p className="text-sm text-gray-600">
                Please try signing up again or contact support if the issue persists.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
