"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { useCheckins } from "@/hooks/useCheckins"
import { apiClient } from "@/lib/api-client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { EnhancedSlider } from "@/components/ui/enhanced-slider"
import { EmojiSelector } from "@/components/ui/emoji-selector"
import { Loader2, Sun, Moon, Brain, Heart, Dumbbell, Users, Sparkles, Calendar, ChevronDown, Smile } from "lucide-react"
import EmojiPicker from 'emoji-picker-react'




type CheckinType = "am" | "pm"

export default function UnifiedCheckin() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, loading: authLoading } = useAuth()
  const { createCheckin, saveDraft, getDrafts } = useCheckins()

  const initialSuggestedType: CheckinType = useMemo(() => {
    const qp = (searchParams?.get("type") as CheckinType) || null
    if (qp === "am" || qp === "pm") return qp
    const hour = new Date().getHours()
    return hour < 15 ? "am" : "pm"
  }, [searchParams])

  const isEditing = useMemo(() => {
    return searchParams?.get("edit") === "true"
  }, [searchParams])

  const [type, setType] = useState<CheckinType>(initialSuggestedType)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [draftId, setDraftId] = useState<string | null>(null)
  const [completedToday, setCompletedToday] = useState<{ am: boolean; pm: boolean }>({ am: false, pm: false })
  const [existingSummary, setExistingSummary] = useState<any | null>(null)

  const [ratings, setRatings] = useState<{ mental: number | null; emotional: number | null; physical: number | null; social: number | null; spiritual: number | null }>({
    mental: null,
    emotional: null,
    physical: null,
    social: null,
    spiritual: null,
  })
  const [notes, setNotes] = useState<{ mental: string; emotional: string; physical: string; social: string; spiritual: string }>({
    mental: "",
    emotional: "",
    physical: "",
    social: "",
    spiritual: "",
  })
  const [expanded, setExpanded] = useState<{ [k: string]: boolean }>({})

  // Emoji state for each dimension
  const [emojis, setEmojis] = useState<{ [k: string]: string[] }>({
    mental: [],
    emotional: [],
    physical: [],
    social: [],
    spiritual: [],
  })

  // New state for enhanced features
  const [gratitude, setGratitude] = useState("")
  const [learning, setLearning] = useState("")
  const [showEmojiPicker, setShowEmojiPicker] = useState<string | null>(null) // tracks which field is showing emoji picker

  // Helper function to add emoji to text fields
  const addEmoji = (emoji: any, fieldType: string) => {
    const emojiChar = emoji.emoji
    if (fieldType === 'gratitude') {
      setGratitude(prev => prev + emojiChar)
    } else if (fieldType === 'learning') {
      setLearning(prev => prev + emojiChar)
    } else {
      // For MEPSS notes
      setNotes(prev => ({
        ...prev,
        [fieldType]: prev[fieldType as keyof typeof prev] + emojiChar
      }))
    }
    setShowEmojiPicker(null)
  }

  // Emoji handling for dimensions
  const handleEmojiAdd = (dimension: string, emoji: string) => {
    setEmojis(prev => ({
      ...prev,
      [dimension]: [...prev[dimension], emoji]
    }))
  }

  const handleEmojiRemove = (dimension: string, emoji: string) => {
    setEmojis(prev => ({
      ...prev,
      [dimension]: prev[dimension].filter(e => e !== emoji)
    }))
  }

  // Close emoji picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showEmojiPicker && !(event.target as Element)?.closest('.emoji-picker-react')) {
        setShowEmojiPicker(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showEmojiPicker])

  const buildJournal = useCallback(() => {
    const parts: string[] = []
    if (notes.mental) parts.push(`Mental: ${notes.mental}`)
    if (notes.emotional) parts.push(`Emotional: ${notes.emotional}`)
    if (notes.physical) parts.push(`Physical: ${notes.physical}`)
    if (notes.social) parts.push(`Social: ${notes.social}`)
    if (notes.spiritual) parts.push(`Spiritual: ${notes.spiritual}`)
    if (gratitude) parts.push(`Gratitude: ${gratitude}`)
    if (learning) parts.push(`Learning: ${learning}`)
    return parts.join('\n') || 'Daily check-in summary'
  }, [notes, gratitude, learning])

  // Load today status and any draft for the selected type
  const loadStatusAndDraft = useCallback(async (activeType: CheckinType) => {
    if (!user) return
    const today = new Date().toISOString().split("T")[0]

    const statusRes = await apiClient.getCheckinStatus(today)
    if (statusRes.success && statusRes.data) {
      setCompletedToday({ am: !!statusRes.data.am.completed, pm: !!statusRes.data.pm.completed })
    }

    // If already completed, fetch summary to display link to confirmation
    if ((statusRes as any).data?.[activeType]?.completed) {
      const res = await apiClient.getCheckins({ date: today, type: activeType })
      if (res.success) {
        const existingCheckin = (res as any).data?.[0] ?? null
        setExistingSummary(existingCheckin)

        // If editing, load the completed check-in data into the form
        if (isEditing && existingCheckin) {
          setRatings({
            mental: existingCheckin.mental_rating ?? null,
            emotional: existingCheckin.emotional_rating ?? null,
            physical: existingCheckin.physical_rating ?? null,
            social: existingCheckin.social_rating ?? null,
            spiritual: existingCheckin.spiritual_rating ?? null,
          })
          setNotes({
            mental: existingCheckin.mental_note || "",
            emotional: existingCheckin.emotional_note || "",
            physical: existingCheckin.physical_note || "",
            social: existingCheckin.social_note || "",
            spiritual: existingCheckin.spiritual_note || "",
          })
          setEmojis({
            mental: existingCheckin.mental_emojis || [],
            emotional: existingCheckin.emotional_emojis || [],
            physical: existingCheckin.physical_emojis || [],
            social: existingCheckin.social_emojis || [],
            spiritual: existingCheckin.spiritual_emojis || [],
          })
          setGratitude(existingCheckin.gratitude || "")
          setLearning(existingCheckin.learning || "")
          setExpanded({
            mental: true,
            emotional: true,
            physical: true,
            social: true,
            spiritual: true,
          })
          // Don't load drafts when editing completed check-in
          return
        }
      }
    } else {
      setExistingSummary(null)
    }

    // Load any draft for this type
    const drafts = await getDrafts({ date: today, type: activeType })
    const d = drafts?.[0]
    if (d) {
      setDraftId(d.id)
      setRatings({
        mental: d.mental_rating ?? null,
        emotional: d.emotional_rating ?? null,
        physical: d.physical_rating ?? null,
        social: d.social_rating ?? null,
        spiritual: d.spiritual_rating ?? null,
      })
      setNotes({
        mental: d.mental_note || "",
        emotional: d.emotional_note || "",
        physical: d.physical_note || "",
        social: d.social_note || "",
        spiritual: d.spiritual_note || "",
      })
      setEmojis({
        mental: d.mental_emojis || [],
        emotional: d.emotional_emojis || [],
        physical: d.physical_emojis || [],
        social: d.social_emojis || [],
        spiritual: d.spiritual_emojis || [],
      })
      // Load gratitude and learning from draft
      setGratitude(d.gratitude || "")
      setLearning(d.learning || "")
      setExpanded((prev) => ({
        ...prev,
        ...(d.mental_rating ? { mental: true } : {}),
        ...(d.emotional_rating ? { emotional: true } : {}),
        ...(d.physical_rating ? { physical: true } : {}),
        ...(d.social_rating ? { social: true } : {}),
        ...(d.spiritual_rating ? { spiritual: true } : {}),
      }))
    } else {
      setDraftId(null)
      setRatings({ mental: null, emotional: null, physical: null, social: null, spiritual: null })
      setNotes({ mental: "", emotional: "", physical: "", social: "", spiritual: "" })
      setEmojis({ mental: [], emotional: [], physical: [], social: [], spiritual: [] })
      setGratitude("")
      setLearning("")
      setExpanded({})
    }
  }, [user, getDrafts, isEditing])

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
    }
  }, [user, authLoading, router])

  useEffect(() => {
    let mounted = true
    const init = async () => {
      if (!user) return
      await loadStatusAndDraft(type)
      if (mounted) setLoading(false)
    }
    init()
    return () => { mounted = false }
  }, [user, type, loadStatusAndDraft])

  // Debounced draft autosave (2s after any change)
  useEffect(() => {
    if (!user) return
    // Don't save drafts if check-in is already completed or if editing
    if ((completedToday as any)[type] && !isEditing) return
    const allRatingsEmpty = Object.values(ratings).every((v) => v == null)
    const allNotesEmpty = Object.values(notes).every((v) => (v || "").trim() === "")
    const gratitudeEmpty = (gratitude || "").trim() === ""
    const learningEmpty = (learning || "").trim() === ""
    if (allRatingsEmpty && allNotesEmpty && gratitudeEmpty && learningEmpty) return

    const t = setTimeout(async () => {
      await saveDraft({
        check_in_type: type,
        current_step: 6,
        mental_rating: ratings.mental ?? undefined,
        mental_note: notes.mental,
        mental_emojis: emojis.mental.length > 0 ? emojis.mental : undefined,
        emotional_rating: ratings.emotional ?? undefined,
        emotional_note: notes.emotional,
        emotional_emojis: emojis.emotional.length > 0 ? emojis.emotional : undefined,
        physical_rating: ratings.physical ?? undefined,
        physical_note: notes.physical,
        physical_emojis: emojis.physical.length > 0 ? emojis.physical : undefined,
        social_rating: ratings.social ?? undefined,
        social_note: notes.social,
        social_emojis: emojis.social.length > 0 ? emojis.social : undefined,
        spiritual_rating: ratings.spiritual ?? undefined,
        spiritual_note: notes.spiritual,
        spiritual_emojis: emojis.spiritual.length > 0 ? emojis.spiritual : undefined,
        gratitude: gratitude,
        learning: learning,
        journal_entry: buildJournal(),
      } as any).then((res: any) => {
        if (res?.id && !draftId) setDraftId(res.id)
      })
    }, 2000)

    return () => clearTimeout(t)
  }, [user, type, ratings, notes, emojis, gratitude, learning, draftId, saveDraft, buildJournal, completedToday, isEditing])

  const canReview = useMemo(() => {
    const allRated = Object.values(ratings).every((v) => typeof v === "number" && v >= 1 && v <= 10)
    return allRated && (!((completedToday as any)[type]) || isEditing)
  }, [ratings, type, completedToday, isEditing])

  const setRating = (k: keyof typeof ratings, v: number) => {
    setRatings((prev) => ({ ...prev, [k]: v }))
    setExpanded((prev) => ({ ...prev, [k]: true }))
  }

  const toggle = (k: keyof typeof ratings) => {
    setExpanded((prev) => ({ ...prev, [k]: !prev[k] }))
  }

  const handleReview = async () => {
    if (!user || !canReview) return
    setSubmitting(true)
    try {
      // Ensure latest draft is saved before navigating
      await saveDraft({
        check_in_type: type,
        current_step: 6,
        mental_rating: ratings.mental ?? undefined,
        mental_note: notes.mental,
        mental_emojis: emojis.mental.length > 0 ? emojis.mental : undefined,
        emotional_rating: ratings.emotional ?? undefined,
        emotional_note: notes.emotional,
        emotional_emojis: emojis.emotional.length > 0 ? emojis.emotional : undefined,
        physical_rating: ratings.physical ?? undefined,
        physical_note: notes.physical,
        physical_emojis: emojis.physical.length > 0 ? emojis.physical : undefined,
        social_rating: ratings.social ?? undefined,
        social_note: notes.social,
        social_emojis: emojis.social.length > 0 ? emojis.social : undefined,
        spiritual_rating: ratings.spiritual ?? undefined,
        spiritual_note: notes.spiritual,
        spiritual_emojis: emojis.spiritual.length > 0 ? emojis.spiritual : undefined,
        gratitude: gratitude,
        learning: learning,
        journal_entry: buildJournal(),
      } as any)

      // Pass gratitude and learning via URL params as workaround for schema cache issue
      const params = new URLSearchParams({ type })
      if (gratitude.trim()) params.set('gratitude', gratitude.trim())
      if (learning.trim()) params.set('learning', learning.trim())

      router.push(`/checkin/review?${params.toString()}`)
    } catch (err: any) {
      console.error("Navigate to review failed:", err)
      alert(err?.message || "Failed to open review")
    } finally {
      setSubmitting(false)
    }
  }
  const metaFor = (v: number | null) => {
    if (v == null) return { label: 'Set rating', text: 'text-gray-500', accent: 'accent-gray-300' }
    if (v >= 1 && v <= 3) return { label: 'Poor', text: 'text-red-600', accent: 'accent-red-500' }
    if (v >= 4 && v <= 6) return { label: 'Meh', text: 'text-amber-600', accent: 'accent-amber-500' }
    if (v >= 7 && v <= 9) return { label: 'Good', text: 'text-green-600', accent: 'accent-green-500' }
    return { label: 'Excellent', text: 'text-emerald-600', accent: 'accent-emerald-600' }
  }


  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>
    )
  }
  if (!user) return null

  const today = new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-100">
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {type === "am" ? <Sun className="h-5 w-5 text-yellow-600" /> : <Moon className="h-5 w-5 text-indigo-600" />}
              <h1 className="text-xl font-bold text-gray-900">{type === "am" ? "Morning" : "Evening"} Check-in</h1>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-gray-600" />
              <span className="text-sm text-gray-600">{today}</span>
            </div>
          </div>
          <div className="mt-3 inline-flex rounded-lg border p-1 bg-gray-50">
            <Button variant={type === "am" ? "default" : "ghost"} size="sm" onClick={() => setType("am")}>AM</Button>
            <Button variant={type === "pm" ? "default" : "ghost"} size="sm" onClick={() => setType("pm")}>PM</Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Completed banner */}
        {(completedToday as any)[type] && !isEditing && (
          <div className="mb-6 p-4 border rounded-lg bg-green-50 text-green-800 flex items-center justify-between">
            <div className="text-sm">You’ve already completed your {type === "am" ? "morning" : "evening"} check-in today.</div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary">Saved</Badge>
              <Button size="sm" onClick={() => router.push('/dashboard')}>Back to Dashboard</Button>
            </div>
          </div>
        )}

        {/* Editing banner */}
        {isEditing && (completedToday as any)[type] && (
          <div className="mb-6 p-4 border rounded-lg bg-blue-50 text-blue-800 flex items-center justify-between">
            <div className="text-sm">You're editing your completed {type === "am" ? "morning" : "evening"} check-in.</div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary">Editing</Badge>
              <Button size="sm" variant="outline" onClick={() => router.push('/dashboard')}>Cancel</Button>
            </div>
          </div>
        )}

        <div className="max-w-2xl mx-auto space-y-6">
          {/* MEPSS Sections */}
          <Card>
            <CardHeader>
  <div className="flex items-center justify-between">
    <CardTitle className="text-base flex items-center gap-2"><Brain className="h-4 w-4 text-purple-600" /> Mental</CardTitle>
    <div className="flex items-center gap-2">
      <span className={`text-sm font-semibold ${metaFor(ratings.mental).text}`}>{metaFor(ratings.mental).label}</span>
      <span className="text-sm font-medium text-gray-700">{(ratings.mental ?? 5)}/10</span>
      <button type="button" aria-label="Toggle" onClick={() => toggle('mental')}>
        <ChevronDown className={`h-4 w-4 transition ${expanded.mental ? 'rotate-180' : ''}`} />
      </button>
    </div>
  </div>
</CardHeader>
            <CardContent className="space-y-3">
              <EnhancedSlider
                value={ratings.mental}
                onChange={(v) => setRating("mental", v)}
                color={metaFor(ratings.mental).color}
              />
              {(expanded.mental || ratings.mental != null) && (
                <div className="space-y-3 transition-all">
                  <EmojiSelector
                    selectedEmojis={emojis.mental}
                    onEmojiAdd={(emoji) => handleEmojiAdd('mental', emoji)}
                    onEmojiRemove={(emoji) => handleEmojiRemove('mental', emoji)}
                    maxEmojis={3}
                  />
                  <div>
                    <Label htmlFor="mental_note">Notes (optional)</Label>
                    <Textarea
                      id="mental_note"
                      value={notes.mental}
                      onChange={(e) => setNotes(p => ({...p, mental: e.target.value}))}
                      className="mt-1"
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
  <div className="flex items-center justify-between">
    <CardTitle className="text-base flex items-center gap-2"><Heart className="h-4 w-4 text-red-600" /> Emotional</CardTitle>
    <div className="flex items-center gap-2">
      <span className={`text-sm font-semibold ${metaFor(ratings.emotional).text}`}>{metaFor(ratings.emotional).label}</span>
      <span className="text-sm font-medium text-gray-700">{(ratings.emotional ?? 5)}/10</span>
      <button type="button" aria-label="Toggle" onClick={() => toggle('emotional')}>
        <ChevronDown className={`h-4 w-4 transition ${expanded.emotional ? 'rotate-180' : ''}`} />
      </button>
    </div>
  </div>
</CardHeader>
            <CardContent className="space-y-3">
              <EnhancedSlider
                value={ratings.emotional}
                onChange={(v) => setRating("emotional", v)}
                color={metaFor(ratings.emotional).color}
              />
              {(expanded.emotional || ratings.emotional != null) && (
                <div className="space-y-3 transition-all">
                  <EmojiSelector
                    selectedEmojis={emojis.emotional}
                    onEmojiAdd={(emoji) => handleEmojiAdd('emotional', emoji)}
                    onEmojiRemove={(emoji) => handleEmojiRemove('emotional', emoji)}
                    maxEmojis={3}
                  />
                  <div>
                    <Label htmlFor="emotional_note">Notes (optional)</Label>
                    <Textarea
                      id="emotional_note"
                      value={notes.emotional}
                      onChange={(e) => setNotes(p => ({...p, emotional: e.target.value}))}
                      className="mt-1"
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
  <div className="flex items-center justify-between">
    <CardTitle className="text-base flex items-center gap-2"><Dumbbell className="h-4 w-4 text-green-600" /> Physical</CardTitle>
    <div className="flex items-center gap-2">
      <span className={`text-sm font-semibold ${metaFor(ratings.physical).text}`}>{metaFor(ratings.physical).label}</span>
      <span className="text-sm font-medium text-gray-700">{(ratings.physical ?? 5)}/10</span>
      <button type="button" aria-label="Toggle" onClick={() => toggle('physical')}>
        <ChevronDown className={`h-4 w-4 transition ${expanded.physical ? 'rotate-180' : ''}`} />
      </button>
    </div>
  </div>
</CardHeader>
            <CardContent className="space-y-3">
              <EnhancedSlider
                value={ratings.physical}
                onChange={(v) => setRating("physical", v)}
                color={metaFor(ratings.physical).color}
              />
              {(expanded.physical || ratings.physical != null) && (
                <div className="space-y-3 transition-all">
                  <EmojiSelector
                    selectedEmojis={emojis.physical}
                    onEmojiAdd={(emoji) => handleEmojiAdd('physical', emoji)}
                    onEmojiRemove={(emoji) => handleEmojiRemove('physical', emoji)}
                    maxEmojis={3}
                  />
                  <div>
                    <Label htmlFor="physical_note">Notes (optional)</Label>
                    <Textarea
                      id="physical_note"
                      value={notes.physical}
                      onChange={(e) => setNotes(p => ({...p, physical: e.target.value}))}
                      className="mt-1"
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
  <div className="flex items-center justify-between">
    <CardTitle className="text-base flex items-center gap-2"><Users className="h-4 w-4 text-blue-600" /> Social</CardTitle>
    <div className="flex items-center gap-2">
      <span className={`text-sm font-semibold ${metaFor(ratings.social).text}`}>{metaFor(ratings.social).label}</span>
      <span className="text-sm font-medium text-gray-700">{(ratings.social ?? 5)}/10</span>
      <button type="button" aria-label="Toggle" onClick={() => toggle('social')}>
        <ChevronDown className={`h-4 w-4 transition ${expanded.social ? 'rotate-180' : ''}`} />
      </button>
    </div>
  </div>
</CardHeader>
            <CardContent className="space-y-3">
              <EnhancedSlider
                value={ratings.social}
                onChange={(v) => setRating("social", v)}
                color={metaFor(ratings.social).color}
              />
              {(expanded.social || ratings.social != null) && (
                <div className="space-y-3 transition-all">
                  <EmojiSelector
                    selectedEmojis={emojis.social}
                    onEmojiAdd={(emoji) => handleEmojiAdd('social', emoji)}
                    onEmojiRemove={(emoji) => handleEmojiRemove('social', emoji)}
                    maxEmojis={3}
                  />
                  <div>
                    <Label htmlFor="social_note">Notes (optional)</Label>
                    <Textarea
                      id="social_note"
                      value={notes.social}
                      onChange={(e) => setNotes(p => ({...p, social: e.target.value}))}
                      className="mt-1"
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
  <div className="flex items-center justify-between">
    <CardTitle className="text-base flex items-center gap-2"><Sparkles className="h-4 w-4 text-indigo-600" /> Spiritual</CardTitle>
    <div className="flex items-center gap-2">
      <span className={`text-sm font-semibold ${metaFor(ratings.spiritual).text}`}>{metaFor(ratings.spiritual).label}</span>
      <span className="text-sm font-medium text-gray-700">{(ratings.spiritual ?? 5)}/10</span>
      <button type="button" aria-label="Toggle" onClick={() => toggle('spiritual')}>
        <ChevronDown className={`h-4 w-4 transition ${expanded.spiritual ? 'rotate-180' : ''}`} />
      </button>
    </div>
  </div>
</CardHeader>
            <CardContent className="space-y-3">
              <EnhancedSlider
                value={ratings.spiritual}
                onChange={(v) => setRating("spiritual", v)}
                color={metaFor(ratings.spiritual).color}
              />
              {(expanded.spiritual || ratings.spiritual != null) && (
                <div className="space-y-3 transition-all">
                  <EmojiSelector
                    selectedEmojis={emojis.spiritual}
                    onEmojiAdd={(emoji) => handleEmojiAdd('spiritual', emoji)}
                    onEmojiRemove={(emoji) => handleEmojiRemove('spiritual', emoji)}
                    maxEmojis={3}
                  />
                  <div>
                    <Label htmlFor="spiritual_note">Notes (optional)</Label>
                    <Textarea
                      id="spiritual_note"
                      value={notes.spiritual}
                      onChange={(e) => setNotes(p => ({...p, spiritual: e.target.value}))}
                      className="mt-1"
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Gratitude section for AM check-ins */}
          {type === "am" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-yellow-600" />
                  What are you grateful for today?
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="gratitude">Share your gratitude</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowEmojiPicker(showEmojiPicker === 'gratitude' ? null : 'gratitude')}
                    className="h-8 w-8 p-0"
                  >
                    <Smile className="h-4 w-4" />
                  </Button>
                </div>
                <div className="relative">
                  <Textarea
                    id="gratitude"
                    value={gratitude}
                    onChange={(e) => setGratitude(e.target.value)}
                    placeholder="I'm grateful for..."
                    rows={3}
                  />
                  {showEmojiPicker === 'gratitude' && (
                    <div className="absolute top-full left-0 z-50 mt-1">
                      <EmojiPicker onEmojiClick={(emoji) => addEmoji(emoji, 'gratitude')} />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Learning section for PM check-ins */}
          {type === "pm" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Brain className="h-4 w-4 text-blue-600" />
                  What did you learn today?
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="learning">Share what you learned</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowEmojiPicker(showEmojiPicker === 'learning' ? null : 'learning')}
                    className="h-8 w-8 p-0"
                  >
                    <Smile className="h-4 w-4" />
                  </Button>
                </div>
                <div className="relative">
                  <Textarea
                    id="learning"
                    value={learning}
                    onChange={(e) => setLearning(e.target.value)}
                    placeholder="Today I learned..."
                    rows={3}
                  />
                  {showEmojiPicker === 'learning' && (
                    <div className="absolute top-full left-0 z-50 mt-1">
                      <EmojiPicker onEmojiClick={(emoji) => addEmoji(emoji, 'learning')} />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          <div className="pt-2">
            <Button className="w-full" onClick={handleReview} disabled={!canReview || submitting}>
              {submitting ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" />Opening Review...</>) : `Review My ${type.toUpperCase()} Check-in`}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

