'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Progress } from '@/components/ui/progress'
import { Loader2, ArrowRight, ArrowLeft, CheckCircle } from 'lucide-react'

interface OnboardingData {
  firstName: string
  lastName: string
  sobrietyDate: string
  treatmentStartDate: string
  treatmentEndDate: string
  emergencyContactName: string
  emergencyContactPhone: string
  phoneNumber: string
}

export default function OnboardingPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [data, setData] = useState<OnboardingData>({
    firstName: '',
    lastName: '',
    sobrietyDate: '',
    treatmentStartDate: '',
    treatmentEndDate: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    phoneNumber: '',
  })

  const totalSteps = 3
  const progress = (currentStep / totalSteps) * 100

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
    }
  }, [user, authLoading, router])

  const handleInputChange = (field: keyof OnboardingData, value: string) => {
    setData(prev => ({ ...prev, [field]: value }))
  }

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1)
    }
  }

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleComplete = async () => {
    if (!user) return

    setLoading(true)
    setError('')

    try {
      // Create user profile
      const { error: profileError } = await supabase
        .from('user_profiles')
        .insert({
          id: user.id,
          email: user.email!,
          first_name: data.firstName || null,
          last_name: data.lastName || null,
          sobriety_date: data.sobrietyDate || null,
          treatment_start_date: data.treatmentStartDate || null,
          treatment_end_date: data.treatmentEndDate || null,
          emergency_contact_name: data.emergencyContactName || null,
          emergency_contact_phone: data.emergencyContactPhone || null,
          phone_number: data.phoneNumber || null,
          onboarding_completed: true,
          last_login: new Date().toISOString(),
          is_online: true,
        })

      if (profileError) {
        throw profileError
      }

      // Get "The Matterdaddy Tribe" group ID
      const { data: group, error: groupError } = await supabase
        .from('groups')
        .select('id')
        .eq('name', 'The Matterdaddy Tribe')
        .single()

      if (groupError) {
        throw groupError
      }

      // Join the user to the group
      const { error: joinError } = await supabase
        .from('user_groups')
        .insert({
          user_id: user.id,
          group_id: group.id,
          is_active: true,
        })

      if (joinError) {
        throw joinError
      }

      // Initialize sobriety streak if sobriety date is provided
      if (data.sobrietyDate) {
        const sobrietyDate = new Date(data.sobrietyDate)
        const daysSober = Math.max(0, Math.floor((Date.now() - sobrietyDate.getTime()) / (1000 * 60 * 60 * 24)))

        const { error: streakError } = await supabase
          .from('streaks')
          .insert({
            user_id: user.id,
            type: 'sobriety',
            current_count: daysSober,
            best_count: daysSober,
            last_activity_date: new Date().toISOString().split('T')[0],
            start_date: data.sobrietyDate,
          })

        if (streakError) {
          console.warn('Failed to create sobriety streak:', streakError)
        }
      }

      // Initialize login streak
      const { error: loginStreakError } = await supabase
        .from('streaks')
        .insert({
          user_id: user.id,
          type: 'login',
          current_count: 1,
          best_count: 1,
          last_activity_date: new Date().toISOString().split('T')[0],
        })

      if (loginStreakError) {
        console.warn('Failed to create login streak:', loginStreakError)
      }

      // Redirect to dashboard
      router.push('/dashboard')
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center px-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-gray-900">
            Welcome to Sangha!
          </CardTitle>
          <CardDescription>
            Let's set up your profile to get you connected with The Matterdaddy Tribe
          </CardDescription>
          <div className="mt-4">
            <Progress value={progress} className="w-full" />
            <p className="text-sm text-gray-600 mt-2">
              Step {currentStep} of {totalSteps}
            </p>
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Step 1: Basic Information */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold mb-4">Basic Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name (Optional)</Label>
                  <Input
                    id="firstName"
                    placeholder="Enter your first name"
                    value={data.firstName}
                    onChange={(e) => handleInputChange('firstName', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name (Optional)</Label>
                  <Input
                    id="lastName"
                    placeholder="Enter your last name"
                    value={data.lastName}
                    onChange={(e) => handleInputChange('lastName', e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Phone Number (Optional)</Label>
                <Input
                  id="phoneNumber"
                  type="tel"
                  placeholder="Enter your phone number"
                  value={data.phoneNumber}
                  onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Step 2: Recovery Information */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold mb-4">Recovery Journey</h3>
              <div className="space-y-2">
                <Label htmlFor="sobrietyDate">Sobriety Date (Optional)</Label>
                <Input
                  id="sobrietyDate"
                  type="date"
                  value={data.sobrietyDate}
                  onChange={(e) => handleInputChange('sobrietyDate', e.target.value)}
                />
                <p className="text-sm text-gray-600">
                  This helps us track your progress and celebrate milestones
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="treatmentStartDate">Treatment Start Date (Optional)</Label>
                  <Input
                    id="treatmentStartDate"
                    type="date"
                    value={data.treatmentStartDate}
                    onChange={(e) => handleInputChange('treatmentStartDate', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="treatmentEndDate">Treatment End Date (Optional)</Label>
                  <Input
                    id="treatmentEndDate"
                    type="date"
                    value={data.treatmentEndDate}
                    onChange={(e) => handleInputChange('treatmentEndDate', e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Emergency Contact */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold mb-4">Emergency Contact</h3>
              <p className="text-sm text-gray-600 mb-4">
                Having an emergency contact helps ensure your safety and provides support when needed.
              </p>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="emergencyContactName">Emergency Contact Name (Optional)</Label>
                  <Input
                    id="emergencyContactName"
                    placeholder="Enter contact name"
                    value={data.emergencyContactName}
                    onChange={(e) => handleInputChange('emergencyContactName', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergencyContactPhone">Emergency Contact Phone (Optional)</Label>
                  <Input
                    id="emergencyContactPhone"
                    type="tel"
                    placeholder="Enter contact phone number"
                    value={data.emergencyContactPhone}
                    onChange={(e) => handleInputChange('emergencyContactPhone', e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8">
            <Button
              variant="outline"
              onClick={handlePrevious}
              disabled={currentStep === 1}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Previous
            </Button>

            {currentStep < totalSteps ? (
              <Button onClick={handleNext}>
                Next
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleComplete} disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Setting up...
                  </>
                ) : (
                  <>
                    Complete Setup
                    <CheckCircle className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
