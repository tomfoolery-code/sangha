'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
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
    let didFinish = false
    const handleAuthCallback = async () => {
      try {
        // 1) If the library already processed the URL, session will be ready
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
        if (sessionError) {
          console.error('Session error:', sessionError)
          setError(sessionError.message)
          return
        }

        const redirectWithProfile = async (userId: string) => {
          setSuccess(true)
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('onboarding_completed')
            .eq('id', userId)
            .maybeSingle()

          setTimeout(() => {
            if (profile?.onboarding_completed) router.push('/dashboard')
            else router.push('/onboarding')
          }, 400)
        }

        if (sessionData.session?.user) {
          await redirectWithProfile(sessionData.session.user.id)
          return
        }

        // 2) No session yet – try explicit exchange as a fallback
        const code = typeof window !== 'undefined' ? new URL(window.location.href).searchParams.get('code') : null
        if (!code) {
          setError('No authorization code found and no active session')
          return
        }

        const { data, error } = await supabase.auth.exchangeCodeForSession(code)
        if (error) {
          console.error('Code exchange error:', error)
          setError(error.message)
          return
        }

        if (data?.user) {
          await redirectWithProfile(data.user.id)
          return
        }

        // 3) Final check in case exchange completed in another tab or via auto init
        const { data: finalSession } = await supabase.auth.getSession()
        if (finalSession.session?.user) {
          await redirectWithProfile(finalSession.session.user.id)
          return
        }

        setError('We could not complete sign-in. Please try the link again.')
      } catch (err: any) {
        console.error('Auth callback error:', err)
        setError(`Authentication error: ${err.message || 'Unknown error'}`)
      } finally {
        didFinish = true
        setLoading(false)
      }
    }

    handleAuthCallback()

    // Safety timeout so the spinner never hangs indefinitely
    const timeout = setTimeout(() => {
      if (!didFinish) {
        setLoading(false)
        setError('Taking longer than expected. If this does not continue, refresh this page.')
      }
    }, 12000)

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
