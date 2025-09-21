"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { useCheckins } from "@/hooks/useCheckins"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Loader2, Sun, Moon, Brain, Heart, Dumbbell, Users, Sparkles, ChevronLeft } from "lucide-react"

export default function ReviewCheckinPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, loading: authLoading } = useAuth()
  const { getDrafts, createCheckin } = useCheckins()

  const type = (searchParams?.get("type") as "am" | "pm") || "am"

  // Get gratitude and learning from URL params (workaround for schema cache issue)
  const gratitudeFromUrl = searchParams?.get("gratitude") || ""
  const learningFromUrl = searchParams?.get("learning") || ""

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [draft, setDraft] = useState<any | null>(null)
  const [shareWithGroup, setShareWithGroup] = useState(true)

  useEffect(() => {
    if (!authLoading && !user) router.push("/login")
  }, [user, authLoading, router])

  const buildJournal = useCallback((d: any) => {
    const parts: string[] = []
    if (d?.mental_note) parts.push(`Mental: ${d.mental_note}`)
    if (d?.emotional_note) parts.push(`Emotional: ${d.emotional_note}`)
    if (d?.physical_note) parts.push(`Physical: ${d.physical_note}`)
    if (d?.social_note) parts.push(`Social: ${d.social_note}`)
    if (d?.spiritual_note) parts.push(`Spiritual: ${d.spiritual_note}`)
    if (d?.gratitude) parts.push(`Gratitude: ${d.gratitude}`)
    if (d?.learning) parts.push(`Learning: ${d.learning}`)
    return parts.join("\n") || "Daily check-in summary"
  }, [])

  useEffect(() => {
    let mounted = true
    const load = async () => {
      if (!user) return
      const today = new Date().toISOString().split("T")[0]
      const drafts = await getDrafts({ date: today, type })
      const d = drafts?.[0]
      if (!mounted) return
      if (!d) {
        // No draft to review; go back to edit
        router.replace(`/checkin?type=${type}`)
        return
      }
      setDraft(d)
      setShareWithGroup(d.shared_with_group ?? true)
      setLoading(false)
    }
    load()
    return () => { mounted = false }
  }, [user, getDrafts, type, router])

  const metaFor = (v: number | null) => {
    if (v == null) return { label: "—", color: "" }
    if (v >= 1 && v <= 3) return { label: "Poor", color: "text-red-600" }
    if (v >= 4 && v <= 6) return { label: "Fair", color: "text-amber-600" }
    if (v >= 7 && v <= 9) return { label: "Good", color: "text-green-600" }
    return { label: "Excellent", color: "text-emerald-600" }
  }

  const handleSubmit = async () => {
    if (!user || !draft) return
    setSubmitting(true)
    try {
      const payload: any = {
        check_in_type: type,
        mental_rating: draft.mental_rating,
        mental_note: draft.mental_note,
        emotional_rating: draft.emotional_rating,
        emotional_note: draft.emotional_note,
        physical_rating: draft.physical_rating,
        physical_note: draft.physical_note,
        social_rating: draft.social_rating,
        social_note: draft.social_note,
        spiritual_rating: draft.spiritual_rating,
        spiritual_note: draft.spiritual_note,
        gratitude: draft.gratitude || gratitudeFromUrl,
        learning: draft.learning || learningFromUrl,
        journal_entry: draft.journal_entry || buildJournal(draft),
        is_private: !shareWithGroup,
      }

      const res = await createCheckin(payload)
      if ((res as any) == null) throw new Error("Failed to submit check-in")
      router.push('/dashboard')
    } catch (err: any) {
      const msg = (err?.message || "").toLowerCase()
      if (msg.includes("already completed")) {
        router.push('/dashboard')
      } else {
        console.error("Submit failed:", err)
        alert(err?.message || "Submission failed")
      }
    } finally {
      setSubmitting(false)
    }
  }

  const today = useMemo(() => new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" }), [])

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>
    )
  }
  if (!user || !draft) return null

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-100">
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => router.push(`/checkin?type=${type}`)} aria-label="Back" className="rounded-md p-1 hover:bg-gray-100">
                <ChevronLeft className="h-5 w-5" />
              </button>
              {type === "am" ? <Sun className="h-5 w-5 text-yellow-600" /> : <Moon className="h-5 w-5 text-indigo-600" />}
              <h1 className="text-xl font-bold text-gray-900">Review {type.toUpperCase()} Check-in</h1>
            </div>
            <div className="text-sm text-gray-600">{today}</div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Summary card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Your ratings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Brain className="h-4 w-4" /> Mental</div>
                <div className="flex items-center gap-2 text-sm">
                  <span className={`font-medium ${metaFor(draft.mental_rating).color}`}>{metaFor(draft.mental_rating).label}</span>
                  <Badge variant="secondary">{draft.mental_rating ?? "-"}/10</Badge>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Heart className="h-4 w-4" /> Emotional</div>
                <div className="flex items-center gap-2 text-sm">
                  <span className={`font-medium ${metaFor(draft.emotional_rating).color}`}>{metaFor(draft.emotional_rating).label}</span>
                  <Badge variant="secondary">{draft.emotional_rating ?? "-"}/10</Badge>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Dumbbell className="h-4 w-4" /> Physical</div>
                <div className="flex items-center gap-2 text-sm">
                  <span className={`font-medium ${metaFor(draft.physical_rating).color}`}>{metaFor(draft.physical_rating).label}</span>
                  <Badge variant="secondary">{draft.physical_rating ?? "-"}/10</Badge>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Users className="h-4 w-4" /> Social</div>
                <div className="flex items-center gap-2 text-sm">
                  <span className={`font-medium ${metaFor(draft.social_rating).color}`}>{metaFor(draft.social_rating).label}</span>
                  <Badge variant="secondary">{draft.social_rating ?? "-"}/10</Badge>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Sparkles className="h-4 w-4" /> Spiritual</div>
                <div className="flex items-center gap-2 text-sm">
                  <span className={`font-medium ${metaFor(draft.spiritual_rating).color}`}>{metaFor(draft.spiritual_rating).label}</span>
                  <Badge variant="secondary">{draft.spiritual_rating ?? "-"}/10</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notes card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Your notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-gray-700">
              {draft.mental_note && <div><span className="font-medium">Mental:</span> {draft.mental_note}</div>}
              {draft.emotional_note && <div><span className="font-medium">Emotional:</span> {draft.emotional_note}</div>}
              {draft.physical_note && <div><span className="font-medium">Physical:</span> {draft.physical_note}</div>}
              {draft.social_note && <div><span className="font-medium">Social:</span> {draft.social_note}</div>}
              {draft.spiritual_note && <div><span className="font-medium">Spiritual:</span> {draft.spiritual_note}</div>}
              {(draft.gratitude || gratitudeFromUrl) && <div><span className="font-medium">Gratitude:</span> {draft.gratitude || gratitudeFromUrl}</div>}
              {(draft.learning || learningFromUrl) && <div><span className="font-medium">Learning:</span> {draft.learning || learningFromUrl}</div>}
              {!draft.mental_note && !draft.emotional_note && !draft.physical_note && !draft.social_note && !draft.spiritual_note && !(draft.gratitude || gratitudeFromUrl) && !(draft.learning || learningFromUrl) && (
                <div className="text-gray-500">No additional notes</div>
              )}
            </CardContent>
          </Card>

          {/* Privacy and actions */}
          <Card>
            <CardContent className="flex items-center justify-between gap-4 py-4">
              <label className="flex items-center gap-2 text-sm text-gray-800">
                <Checkbox checked={shareWithGroup} onCheckedChange={(v) => setShareWithGroup(Boolean(v))} />
                Share with my group
              </label>
              <div className="flex items-center gap-3">
                <Button variant="outline" onClick={() => router.push(`/checkin?type=${type}`)}>Back to Edit</Button>
                <Button onClick={handleSubmit} disabled={submitting}>
                  {submitting ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" />Submitting...</>) : "Submit Check-in for Publishing"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

