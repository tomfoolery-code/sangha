'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { apiClient } from '@/lib/api-client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Loader2, Heart, Users, Calendar, Target, LogOut, CheckCircle, Sun, Moon, Edit3, Clock } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface UserProfile {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  last_login: string | null
  created_at: string
  onboarding_completed: boolean
}

interface UserStreaks {
  sobriety_days: number
  login_streak: number
}



interface UserGroup {
  name: string
  member_count: number
}

export default function DashboardPage() {
  const { user, session, signOut, loading: authLoading } = useAuth()
  const router = useRouter()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [streaks, setStreaks] = useState<UserStreaks>({ sobriety_days: 0, login_streak: 0 })
  const [groups, setGroups] = useState<UserGroup[]>([])
  const [checkinStatus, setCheckinStatus] = useState({
    am: { completed: false, has_draft: false, draft_step: 1 },
    pm: { completed: false, has_draft: false, draft_step: 1 }
  })
  const [loading, setLoading] = useState(true)
  const fetchingRef = useRef(false)

  const fetchUserData = useCallback(async () => {
    if (!user) return
    if (fetchingRef.current) return
    fetchingRef.current = true

    console.log('Fetching dashboard data for user:', user.id)

    try {
      // Use the dashboard API endpoint
      const response = await apiClient.getDashboardData()
      const dashboardData = response.data

      if (dashboardData) {
        setProfile(dashboardData.profile)
        setStreaks(dashboardData.streaks)
        setGroups(dashboardData.groups)
        // Accept both camelCase and snake_case from the API
        setCheckinStatus(dashboardData.checkinStatus || dashboardData.checkin_status)
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      fetchingRef.current = false
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
      return
    }

    if (user) {
      fetchUserData()
    }
  }, [user, authLoading, router, fetchUserData])

  const handleSignOut = async () => {
    await signOut()
    router.push('/')
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  const displayName = profile?.first_name
    ? `${profile.first_name}${profile.last_name ? ` ${profile.last_name}` : ''}`
    : profile?.email?.split('@')[0] || 'User'

  // Check if this is a new user (created today)
  const isNewUser = profile?.created_at
    ? new Date(profile.created_at).toDateString() === new Date().toDateString()
    : false

  const welcomeMessage = isNewUser ? `Welcome, ${displayName}!` : `Welcome back, ${displayName}!`

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {welcomeMessage}
              </h1>
              <p className="text-gray-600">
                {new Date().toLocaleDateString('en-US', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </p>
            </div>
            <Button variant="outline" onClick={handleSignOut}>
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Days Sober</CardTitle>
              <Heart className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{streaks.sobriety_days}</div>
              <p className="text-xs text-muted-foreground">
                {streaks.sobriety_days > 0 ? 'Keep up the great work!' : 'Your journey starts here!'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Login Streak</CardTitle>
              <Calendar className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{streaks.login_streak}</div>
              <p className="text-xs text-muted-foreground">
                {streaks.login_streak === 1 ? 'Great start!' : 'Daily engagement matters'}
              </p>
            </CardContent>
          </Card>


        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Target className="mr-2 h-5 w-5" />
                Daily Check-in
              </CardTitle>
              <CardDescription>
                See your AM/PM status and pick what to do next
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* AM row */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sun className="h-4 w-4 text-yellow-600" />
                  <span className="font-medium">Morning</span>
                  {checkinStatus?.am?.completed ? (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" /> Completed
                    </span>
                  ) : checkinStatus?.am?.has_draft ? (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 flex items-center gap-1">
                      <Edit3 className="h-3 w-3" /> In progress
                    </span>
                  ) : (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">Not started</span>
                  )}
                </div>
                <div className="flex-1 sm:flex-none">
                  {checkinStatus?.am?.completed ? (
                    <Button className="w-full sm:w-auto" variant="outline" onClick={() => router.push('/checkin/confirmation?type=am')}>
                      View
                    </Button>
                  ) : checkinStatus?.am?.has_draft ? (
                    <Button className="w-full sm:w-auto bg-amber-600 hover:bg-amber-700 text-white" onClick={() => router.push('/checkin/am')}>
                      Resume
                    </Button>
                  ) : (
                    <Button className="w-full sm:w-auto" onClick={() => router.push('/checkin/am')}>
                      Start
                    </Button>
                  )}
                </div>
              </div>

              {/* PM row */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Moon className="h-4 w-4 text-indigo-600" />
                  <span className="font-medium">Evening</span>
                  {checkinStatus?.pm?.completed ? (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" /> Completed
                    </span>
                  ) : checkinStatus?.pm?.has_draft ? (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 flex items-center gap-1">
                      <Edit3 className="h-3 w-3" /> In progress
                    </span>
                  ) : (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">Not started</span>
                  )}
                </div>
                <div className="flex-1 sm:flex-none">
                  {checkinStatus?.pm?.completed ? (
                    <Button className="w-full sm:w-auto" variant="outline" onClick={() => router.push('/checkin/confirmation?type=pm')}>
                      View
                    </Button>
                  ) : checkinStatus?.pm?.has_draft ? (
                    <Button className="w-full sm:w-auto bg-amber-600 hover:bg-amber-700 text-white" onClick={() => router.push('/checkin/pm')}>
                      Resume
                    </Button>
                  ) : (
                    <Button className="w-full sm:w-auto" onClick={() => router.push('/checkin/pm')}>
                      Start
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="mr-2 h-5 w-5" />
                Community Feed
              </CardTitle>
              <CardDescription>
                See what your community members are sharing
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full" disabled>
                View Feed (Coming Soon)
              </Button>
            </CardContent>
          </Card>
        </div>


      </div>
    </div>
  )
}
