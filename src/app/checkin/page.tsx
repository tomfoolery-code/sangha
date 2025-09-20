'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { useCheckins } from '@/hooks/useCheckins'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Loader2, Sun, Moon, Heart, CheckCircle, Clock } from 'lucide-react'

interface CheckinStatus {
  amCompleted: boolean
  pmCompleted: boolean
  amInProgress: boolean
  pmInProgress: boolean
}

export default function CheckinPage() {
  const { user, loading: authLoading } = useAuth()
  const { getCheckinStatus } = useCheckins()
  const router = useRouter()
  const [currentTime, setCurrentTime] = useState(new Date())
  const [checkinStatus, setCheckinStatus] = useState<CheckinStatus>({
    amCompleted: false,
    pmCompleted: false,
    amInProgress: false,
    pmInProgress: false
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
    }
  }, [user, authLoading, router])

  useEffect(() => {
    if (user) {
      fetchCheckinStatus()
    }
  }, [user])

  const fetchCheckinStatus = async () => {
    if (!user) return

    try {
      setLoading(true)
      const statusData = await getCheckinStatus()

      if (statusData) {
        setCheckinStatus({
          amCompleted: statusData.am.completed,
          pmCompleted: statusData.pm.completed,
          amInProgress: statusData.am.has_draft,
          pmInProgress: statusData.pm.has_draft
        })
      }
    } catch (error) {
      console.error('Error fetching check-in status:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const getButtonText = (type: 'am' | 'pm') => {
    if (type === 'am') {
      if (checkinStatus.amCompleted) return 'Completed'
      if (checkinStatus.amInProgress) return 'Resume Morning Check-in'
      return 'Start Morning Check-in'
    } else {
      if (checkinStatus.pmCompleted) return 'Completed'
      if (checkinStatus.pmInProgress) return 'Resume Evening Check-in'
      return 'Start Evening Check-in'
    }
  }

  const getButtonVariant = (type: 'am' | 'pm') => {
    if (type === 'am') {
      if (checkinStatus.amCompleted) return 'secondary'
      return suggestedType === 'am' ? 'default' : 'outline'
    } else {
      if (checkinStatus.pmCompleted) return 'secondary'
      return suggestedType === 'pm' ? 'default' : 'outline'
    }
  }

  const isButtonDisabled = (type: 'am' | 'pm') => {
    return type === 'am' ? checkinStatus.amCompleted : checkinStatus.pmCompleted
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!user) {
    return null
  }

  const hour = currentTime.getHours()
  const isAM = hour < 12
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const suggestedType = hour < 15 ? 'am' : 'pm' // Suggest AM before 3 PM, PM after

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Daily Check-in</h1>
              <p className="text-gray-600">{greeting}! Ready to check in?</p>
            </div>
            <Button variant="outline" onClick={() => router.push('/dashboard')}>
              Back to Dashboard
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-2">
              Choose Your Check-in Type
            </h2>
            <p className="text-gray-600">
              Complete your MEPSS check-in to track your well-being and connect with your community
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* AM Check-in */}
            <Card className={`cursor-pointer transition-all hover:shadow-lg ${suggestedType === 'am' ? 'ring-2 ring-blue-500 bg-blue-50' : ''}`}>
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 p-3 bg-yellow-100 rounded-full w-fit">
                  <Sun className="h-8 w-8 text-yellow-600" />
                </div>
                <CardTitle className="flex items-center justify-center gap-2">
                  Morning Check-in
                  {checkinStatus.amCompleted && (
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Completed
                    </Badge>
                  )}
                  {checkinStatus.amInProgress && !checkinStatus.amCompleted && (
                    <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                      <Clock className="w-3 h-3 mr-1" />
                      In Progress
                    </Badge>
                  )}
                  {suggestedType === 'am' && !checkinStatus.amCompleted && !checkinStatus.amInProgress && (
                    <span className="text-xs bg-blue-500 text-white px-2 py-1 rounded-full">
                      Suggested
                    </span>
                  )}
                </CardTitle>
                <CardDescription>
                  Rate your current MEPSS state and share what you're grateful for today
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  className="w-full"
                  onClick={() => router.push('/checkin/am')}
                  variant={getButtonVariant('am')}
                  disabled={isButtonDisabled('am')}
                >
                  {getButtonText('am')}
                </Button>
              </CardContent>
            </Card>

            {/* PM Check-in */}
            <Card className={`cursor-pointer transition-all hover:shadow-lg ${suggestedType === 'pm' ? 'ring-2 ring-blue-500 bg-blue-50' : ''}`}>
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 p-3 bg-indigo-100 rounded-full w-fit">
                  <Moon className="h-8 w-8 text-indigo-600" />
                </div>
                <CardTitle className="flex items-center justify-center gap-2">
                  Evening Check-in
                  {checkinStatus.pmCompleted && (
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Completed
                    </Badge>
                  )}
                  {checkinStatus.pmInProgress && !checkinStatus.pmCompleted && (
                    <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                      <Clock className="w-3 h-3 mr-1" />
                      In Progress
                    </Badge>
                  )}
                  {suggestedType === 'pm' && !checkinStatus.pmCompleted && !checkinStatus.pmInProgress && (
                    <span className="text-xs bg-blue-500 text-white px-2 py-1 rounded-full">
                      Suggested
                    </span>
                  )}
                </CardTitle>
                <CardDescription>
                  Reflect on your MEPSS dimensions and share what you learned today
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  className="w-full"
                  onClick={() => router.push('/checkin/pm')}
                  variant={getButtonVariant('pm')}
                  disabled={isButtonDisabled('pm')}
                >
                  {getButtonText('pm')}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Info Section */}
          <div className="mt-8 bg-white rounded-lg p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <Heart className="mr-2 h-5 w-5 text-red-500" />
              About MEPSS Check-ins
            </h3>
            <div className="space-y-3 text-gray-600">
              <p>
                <strong>MEPSS</strong> stands for Mental, Emotional, Physical, Social, and Spiritual well-being.
                Regular check-ins help you track your recovery journey and stay connected with your support community.
              </p>
              <div className="grid md:grid-cols-2 gap-4 mt-4">
                <div>
                  <h4 className="font-medium text-gray-800">Morning Check-in</h4>
                  <p className="text-sm">Rate how you're feeling and share gratitude</p>
                </div>
                <div>
                  <h4 className="font-medium text-gray-800">Evening Check-in</h4>
                  <p className="text-sm">Reflect on your day and lessons learned</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
