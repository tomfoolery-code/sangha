'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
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

interface CheckinStatus {
  status: 'not-started' | 'in-progress' | 'completed'
  draftId?: string
  completedId?: string
  currentStep?: number
}

interface TodayCheckins {
  am: CheckinStatus
  pm: CheckinStatus
}

interface UserGroup {
  groups: {
    name: string
    member_count: number
  }
}

export default function DashboardPage() {
  const { user, session, signOut, loading: authLoading } = useAuth()
  const router = useRouter()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [streaks, setStreaks] = useState<UserStreaks>({ sobriety_days: 0, login_streak: 0 })
  const [groups, setGroups] = useState<UserGroup[]>([])
  const [todayCheckins, setTodayCheckins] = useState<TodayCheckins>({
    am: { status: 'not-started' },
    pm: { status: 'not-started' }
  })
  const [loading, setLoading] = useState(true)
  const fetchingRef = useRef(false)

  const fetchUserData = useCallback(async () => {
    if (!user) return
    if (fetchingRef.current) return
    fetchingRef.current = true

    console.log('Auth state:', { user: user.id, session: session?.access_token ? 'present' : 'missing' })
    console.log('Fetching data for user:', user.id)

    // Check current session
    const { data: currentSession } = await supabase.auth.getSession()
    console.log('Current session:', currentSession.session ? 'active' : 'none')

    try {
      // Fetch user profile
      const { data: profileData, error: profileError } = await supabase
        .from('user_profiles')
        .select('id, email, first_name, last_name, last_login, created_at, onboarding_completed')
        .eq('id', user.id)
        .single()

      console.log('Profile query result:', { profileData, profileError })

      if (profileError) {
        console.error('Error fetching profile:', profileError)
        console.error('Profile error details:', JSON.stringify(profileError, null, 2))
      } else {
        setProfile(profileData)
      }

      // Fetch user streaks
      const { data: streaksData, error: streaksError } = await supabase
        .from('streaks')
        .select('type, current_count')
        .eq('user_id', user.id)

      console.log('Streaks query result:', { streaksData, streaksError })

      if (streaksError) {
        console.error('Error fetching streaks:', streaksError)
        console.error('Streaks error details:', JSON.stringify(streaksError, null, 2))
      } else {
        const sobrietyStreak = streaksData?.find(s => s.type === 'sobriety')
        const loginStreak = streaksData?.find(s => s.type === 'login')

        console.log('Parsed streaks:', { sobrietyStreak, loginStreak })

        setStreaks({
          sobriety_days: sobrietyStreak?.current_count || 0,
          login_streak: loginStreak?.current_count || 0
        })
      }

      // Fetch user groups
      const { data: groupsData, error: groupsError } = await supabase
        .from('user_groups')
        .select(`
          groups (
            name,
            member_count
          )
        `)
        .eq('user_id', user.id)
        .eq('is_active', true)

      console.log('Groups query result:', { groupsData, groupsError })

      if (groupsError) {
        console.error('Error fetching groups:', groupsError)
        console.error('Groups error details:', JSON.stringify(groupsError, null, 2))
      } else {
        setGroups(groupsData || [])
      }

      // Fetch today's check-ins and drafts
      const today = new Date().toISOString().split('T')[0]

      // Check for completed check-ins
      const { data: checkinsData, error: checkinsError } = await supabase
        .from('checkins')
        .select('id, type')
        .eq('user_id', user.id)
        .eq('checkin_date', today)

      // Check for drafts
      const { data: draftsData, error: draftsError } = await supabase
        .from('check_in_drafts')
        .select('id, check_in_type, current_step')
        .eq('user_id', user.id)
        .eq('draft_date', today)

      if (!checkinsError && !draftsError) {
        const amCompleted = checkinsData?.find(c => c.type === 'am')
        const pmCompleted = checkinsData?.find(c => c.type === 'pm')
        const amDraft = draftsData?.find(d => d.check_in_type === 'am')
        const pmDraft = draftsData?.find(d => d.check_in_type === 'pm')

        setTodayCheckins({
          am: {
            status: amCompleted ? 'completed' : amDraft ? 'in-progress' : 'not-started',
            completedId: amCompleted?.id,
            draftId: amDraft?.id,
            currentStep: amDraft?.current_step
          },
          pm: {
            status: pmCompleted ? 'completed' : pmDraft ? 'in-progress' : 'not-started',
            completedId: pmCompleted?.id,
            draftId: pmDraft?.id,
            currentStep: pmDraft?.current_step
          }
        })
      }
    } catch (error) {
      console.error('Error fetching user data:', error)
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
                {todayCheckins.am.status === 'completed' ? (
                  <div className="flex items-center gap-1 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <span>Complete</span>
                  </div>
                ) : todayCheckins.am.status === 'in-progress' ? (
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
                {todayCheckins.pm.status === 'completed' ? (
                  <div className="flex items-center gap-1 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <span>Complete</span>
                  </div>
                ) : todayCheckins.pm.status === 'in-progress' ? (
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
                  if (todayCheckins.am.status === 'completed' && todayCheckins.pm.status === 'completed') {
                    router.push('/checkin')
                    return
                  }

                  // If AM is in progress, resume AM
                  if (todayCheckins.am.status === 'in-progress') {
                    router.push('/checkin/am')
                    return
                  }

                  // If PM is in progress, resume PM
                  if (todayCheckins.pm.status === 'in-progress') {
                    router.push('/checkin/pm')
                    return
                  }

                  // If AM not completed and it's before 3 PM, suggest AM
                  if (todayCheckins.am.status === 'not-started' && hour < 15) {
                    router.push('/checkin/am')
                    return
                  }

                  // If PM not completed and it's after 3 PM, suggest PM
                  if (todayCheckins.pm.status === 'not-started' && hour >= 15) {
                    router.push('/checkin/pm')
                    return
                  }

                  // Default to check-in selection page
                  router.push('/checkin')
                }}
                variant={todayCheckins.am.status === 'completed' && todayCheckins.pm.status === 'completed' ? "outline" : "default"}
              >
                {(() => {
                  if (todayCheckins.am.status === 'completed' && todayCheckins.pm.status === 'completed') {
                    return "View Check-ins"
                  }
                  if (todayCheckins.am.status === 'in-progress') {
                    return "Resume AM Check-in"
                  }
                  if (todayCheckins.pm.status === 'in-progress') {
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
                      <h3 className="font-medium">{userGroup.groups.name}</h3>
                      <p className="text-sm text-gray-600">
                        {userGroup.groups.member_count} members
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
