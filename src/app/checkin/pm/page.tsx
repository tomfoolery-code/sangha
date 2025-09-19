'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Progress } from '@/components/ui/progress'
import { MepssRating } from '@/components/MepssRating'
import { Loader2, Moon, Brain, Heart, Dumbbell, Users, Sparkles, ArrowLeft, Calendar, BookOpen } from 'lucide-react'
import { toast } from 'sonner'

interface CheckinData {
  mental_rating: number
  mental_note: string
  emotional_rating: number
  emotional_note: string
  physical_rating: number
  physical_note: string
  social_rating: number
  social_note: string
  spiritual_rating: number
  spiritual_note: string
  journal_entry: string
  is_private: boolean
}

export default function PMCheckinPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [autoSaving, setAutoSaving] = useState(false)
  const [loadingDraft, setLoadingDraft] = useState(true)
  const [currentStep, setCurrentStep] = useState(1)
  const [existingDraftId, setExistingDraftId] = useState<string | null>(null)
  const totalSteps = 6
  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
  
  const [checkinData, setCheckinData] = useState<CheckinData>({
    mental_rating: 5,
    mental_note: '',
    emotional_rating: 5,
    emotional_note: '',
    physical_rating: 5,
    physical_note: '',
    social_rating: 5,
    social_note: '',
    spiritual_rating: 5,
    spiritual_note: '',
    journal_entry: '',
    is_private: false
  })

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
    }
  }, [user, authLoading, router])

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  // Load existing draft on component mount
  useEffect(() => {
    const loadExistingDraft = async () => {
      if (!user) return

      try {
        const today = new Date().toISOString().split('T')[0]

        // Check if already completed
        const { data: existingCheckin } = await supabase
          .from('checkins')
          .select('id')
          .eq('user_id', user.id)
          .eq('type', 'pm')
          .eq('checkin_date', today)
          .single()

        if (existingCheckin) {
          toast.info('You have already completed your evening check-in for today! 🌙')
          router.push('/dashboard')
          return
        }

        // Check for existing draft
        const { data: existingDraft } = await supabase
          .from('check_in_drafts')
          .select('*')
          .eq('user_id', user.id)
          .eq('check_in_type', 'pm')
          .eq('draft_date', today)
          .single()

        if (existingDraft) {
          // Load draft data
          setExistingDraftId(existingDraft.id)
          setCurrentStep(1) // Always start from beginning for review
          setCheckinData({
            mental_rating: existingDraft.mental_rating || 5,
            mental_note: existingDraft.mental_note || '',
            emotional_rating: existingDraft.emotional_rating || 5,
            emotional_note: existingDraft.emotional_note || '',
            physical_rating: existingDraft.physical_rating || 5,
            physical_note: existingDraft.physical_note || '',
            social_rating: existingDraft.social_rating || 5,
            social_note: existingDraft.social_note || '',
            spiritual_rating: existingDraft.spiritual_rating || 5,
            spiritual_note: existingDraft.spiritual_note || '',
            journal_entry: existingDraft.journal_entry || '',
            is_private: !existingDraft.shared_with_group
          })
          toast.success('Resuming your evening check-in! 📝')
        }
      } catch (error) {
        console.error('Error loading draft:', error)
      } finally {
        setLoadingDraft(false)
      }
    }

    if (user) {
      loadExistingDraft()
    }
  }, [user, router])

  if (!user) {
    return null
  }

  if (loadingDraft) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="flex items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
          <span className="text-gray-600">Loading your check-in...</span>
        </div>
      </div>
    )
  }

  const updateRating = (dimension: keyof CheckinData, value: number, note: string) => {
    setCheckinData(prev => ({
      ...prev,
      [dimension]: value,
      [`${dimension.replace('_rating', '_note')}`]: note
    }))
  }

  const autoSave = async () => {
    if (!user) return

    try {
      setAutoSaving(true)

      const today = new Date().toISOString().split('T')[0]
      const draftData = {
        user_id: user.id,
        check_in_type: 'pm',
        current_step: currentStep,
        mental_rating: checkinData.mental_rating,
        mental_note: checkinData.mental_note,
        emotional_rating: checkinData.emotional_rating,
        emotional_note: checkinData.emotional_note,
        physical_rating: checkinData.physical_rating,
        physical_note: checkinData.physical_note,
        social_rating: checkinData.social_rating,
        social_note: checkinData.social_note,
        spiritual_rating: checkinData.spiritual_rating,
        spiritual_note: checkinData.spiritual_note,
        journal_entry: checkinData.journal_entry,
        shared_with_group: !checkinData.is_private,
        draft_date: today
      }

      if (existingDraftId) {
        // Update existing draft
        await supabase
          .from('check_in_drafts')
          .update(draftData)
          .eq('id', existingDraftId)
      } else {
        // Create new draft
        const { data: newDraft } = await supabase
          .from('check_in_drafts')
          .insert(draftData)
          .select('id')
          .single()

        if (newDraft) {
          setExistingDraftId(newDraft.id)
        }
      }
    } catch (error) {
      console.error('Auto-save failed:', error)
    } finally {
      setAutoSaving(false)
    }
  }

  const handleNext = async () => {
    if (currentStep < totalSteps) {
      await autoSave()
      setCurrentStep(currentStep + 1)
    }
  }

  const handlePrevious = async () => {
    if (currentStep > 1) {
      await autoSave()
      setCurrentStep(currentStep - 1)
    }
  }

  const submitCheckin = async () => {
    if (!user) return

    try {
      setLoading(true)
      const today = new Date().toISOString().split('T')[0]

      // First check if a check-in already exists for today
      const { data: existingCheckin, error: checkError } = await supabase
        .from('checkins')
        .select('id, created_at')
        .eq('user_id', user.id)
        .eq('type', 'pm')
        .eq('checkin_date', today)
        .single()

      if (checkError && checkError.code !== 'PGRST116') {
        // PGRST116 is "not found" which is expected if no check-in exists
        console.error('Error checking existing check-in:', checkError)
        toast.error('Failed to check existing check-in')
        return
      }

      if (existingCheckin) {
        // Check-in already exists for today
        toast.error('You have already completed your evening check-in for today! 🌙')
        router.push('/dashboard')
        return
      }

      // Proceed with submission since no existing check-in found
      const { error } = await supabase
        .from('checkins')
        .insert({
          user_id: user.id,
          type: 'pm',
          mental_rating: checkinData.mental_rating,
          mental_note: checkinData.mental_note,
          emotional_rating: checkinData.emotional_rating,
          emotional_note: checkinData.emotional_note,
          physical_rating: checkinData.physical_rating,
          physical_note: checkinData.physical_note,
          social_rating: checkinData.social_rating,
          social_note: checkinData.social_note,
          spiritual_rating: checkinData.spiritual_rating,
          spiritual_note: checkinData.spiritual_note,
          journal_entry: checkinData.journal_entry,
          is_private: checkinData.is_private,
          checkin_date: today
        })

      if (error) {
        console.error('Error submitting check-in:', error)
        if (error.code === '23505') {
          // Unique constraint violation - handle gracefully
          toast.error('You have already completed your evening check-in for today! 🌙')
        } else {
          toast.error('Failed to submit check-in')
        }
        return
      }

      // Clean up any draft for this check-in type
      if (existingDraftId) {
        await supabase
          .from('check_in_drafts')
          .delete()
          .eq('id', existingDraftId)
      }

      toast.success('Evening check-in completed! 🌙')
      router.push('/dashboard')
    } catch (error: any) {
      console.error('Error submitting check-in:', error)
      toast.error(error.message || 'Failed to submit check-in')
    } finally {
      setLoading(false)
    }
  }

  const progress = (currentStep / totalSteps) * 100

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={() => router.push('/checkin')}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <Moon className="h-5 w-5 text-indigo-600" />
                  Evening Check-in
                </h1>
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>{currentDate}</span>
                  </div>
                  <span>•</span>
                  <span>Step {currentStep} of {totalSteps}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {autoSaving && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Auto-saving...</span>
                </div>
              )}
            </div>
          </div>
          <Progress value={progress} className="mt-3" />
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          {currentStep === 1 && (
            <MepssRating
              dimension="Mentally"
              value={checkinData.mental_rating}
              note={checkinData.mental_note}
              onChange={(value, note) => updateRating('mental_rating', value, note)}
              icon={<Brain className="h-5 w-5 text-purple-600" />}
              description="How has your mental clarity been throughout the day?"
            />
          )}

          {currentStep === 2 && (
            <MepssRating
              dimension="Emotionally"
              value={checkinData.emotional_rating}
              note={checkinData.emotional_note}
              onChange={(value, note) => updateRating('emotional_rating', value, note)}
              icon={<Heart className="h-5 w-5 text-red-600" />}
              description="How have you been feeling emotionally today?"
            />
          )}

          {currentStep === 3 && (
            <MepssRating
              dimension="Physically"
              value={checkinData.physical_rating}
              note={checkinData.physical_note}
              onChange={(value, note) => updateRating('physical_rating', value, note)}
              icon={<Dumbbell className="h-5 w-5 text-green-600" />}
              description="How has your physical health and energy been today?"
            />
          )}

          {currentStep === 4 && (
            <MepssRating
              dimension="Socially"
              value={checkinData.social_rating}
              note={checkinData.social_note}
              onChange={(value, note) => updateRating('social_rating', value, note)}
              icon={<Users className="h-5 w-5 text-blue-600" />}
              description="How connected have you felt to others today?"
            />
          )}

          {currentStep === 5 && (
            <MepssRating
              dimension="Spiritually"
              value={checkinData.spiritual_rating}
              note={checkinData.spiritual_note}
              onChange={(value, note) => updateRating('spiritual_rating', value, note)}
              icon={<Sparkles className="h-5 w-5 text-indigo-600" />}
              description="How connected have you felt to your spiritual self today?"
            />
          )}

          {currentStep === 6 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-indigo-600" />
                  Learning Reflection
                </CardTitle>
                <CardDescription>
                  What did you learn today? Reflect on insights, challenges overcome, or wisdom gained.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="learning">What did you learn today?</Label>
                  <Textarea
                    id="learning"
                    placeholder="Today I learned..."
                    value={checkinData.journal_entry}
                    onChange={(e) => setCheckinData(prev => ({ ...prev, journal_entry: e.target.value }))}
                    className="min-h-[120px]"
                  />
                </div>

                <div className="flex items-center space-x-2 p-4 bg-gray-50 rounded-lg">
                  <Switch
                    id="private"
                    checked={checkinData.is_private}
                    onCheckedChange={(checked) => setCheckinData(prev => ({ ...prev, is_private: checked }))}
                  />
                  <Label htmlFor="private" className="text-sm">
                    Keep this check-in private (won't be shared with your group)
                  </Label>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Navigation */}
          <div className="flex justify-between mt-8">
            <Button
              variant="outline"
              onClick={handlePrevious}
              disabled={currentStep === 1}
            >
              Previous
            </Button>

            {currentStep < totalSteps ? (
              <Button onClick={handleNext}>
                Next
              </Button>
            ) : (
              <Button onClick={submitCheckin} disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  'Complete Check-in'
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
