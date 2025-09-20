'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { apiClient } from '@/lib/api-client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Loader2, Heart, Users, Calendar, Target, LogOut, CheckCircle, Sun, Moon } from 'lucide-react'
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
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

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Community Groups</CardTitle>
              <Users className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{groups.length}</div>
              <p className="text-xs text-muted-foreground">
                Connected communities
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
                Complete your MEPSS check-in to track your well-being
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Sun className="h-4 w-4 text-yellow-600" />
                  <span>Morning</span>
                </div>
                {checkinStatus?.am?.completed ? (
                  <div className="flex items-center gap-1 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <span>Complete</span>
                  </div>
                ) : checkinStatus?.am?.has_draft ? (
                  <div className="flex items-center gap-1 text-blue-600">
                    <Loader2 className="h-4 w-4" />
                    <span>In Progress</span>
                  </div>
                ) : (
                  <span className="text-gray-500">Not Started</span>
                )}
              </div>

              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Moon className="h-4 w-4 text-indigo-600" />
                  <span>Evening</span>
                </div>
                {checkinStatus?.pm?.completed ? (
                  <div className="flex items-center gap-1 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <span>Complete</span>
                  </div>
                ) : checkinStatus?.pm?.has_draft ? (
                  <div className="flex items-center gap-1 text-blue-600">
                    <Loader2 className="h-4 w-4" />
                    <span>In Progress</span>
                  </div>
                ) : (
                  <span className="text-gray-500">Not Started</span>
                )}
              </div>

              <Button
                className="w-full"
                onClick={() => {
                  // Determine which check-in to navigate to
                  const now = new Date()
                  const hour = now.getHours()

                  // If both completed, go to general check-in page
                  if (checkinStatus?.am?.completed && checkinStatus?.pm?.completed) {
                    router.push('/checkin')
                    return
                  }

                  // If AM is in progress, resume AM
                  if (checkinStatus?.am?.has_draft) {
                    router.push('/checkin/am')
                    return
                  }

                  // If PM is in progress, resume PM
                  if (checkinStatus?.pm?.has_draft) {
                    router.push('/checkin/pm')
                    return
                  }

                  // If AM not completed and it's before 3 PM, suggest AM
                  if (!checkinStatus?.am?.completed && hour < 15) {
                    router.push('/checkin/am')
                    return
                  }

                  // If PM not completed and it's after 3 PM, suggest PM
                  if (!checkinStatus?.pm?.completed && hour >= 15) {
                    router.push('/checkin/pm')
                    return
                  }

                  // Default to check-in selection page
                  router.push('/checkin')
                }}
                variant={checkinStatus?.am?.completed && checkinStatus?.pm?.completed ? "outline" : "default"}
              >
                {(() => {
                  if (checkinStatus?.am?.completed && checkinStatus?.pm?.completed) {
                    return "View Check-ins"
                  }
                  if (checkinStatus?.am?.has_draft) {
                    return "Resume AM Check-in"
                  }
                  if (checkinStatus?.pm?.has_draft) {
                    return "Resume PM Check-in"
                  }
                  return "Start Check-in"
                })()}
              </Button>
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

        {/* Groups */}
        <Card>
          <CardHeader>
            <CardTitle>Your Communities</CardTitle>
            <CardDescription>
              Groups you're part of in your recovery journey
            </CardDescription>
          </CardHeader>
          <CardContent>
            {groups.length > 0 ? (
              <div className="space-y-3">
                {groups.map((userGroup, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <h3 className="font-medium">{userGroup.name}</h3>
                      <p className="text-sm text-gray-600">
                        {userGroup.member_count} members
                      </p>
                    </div>
                    <Badge variant="secondary">Active</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-600">No groups joined yet.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
