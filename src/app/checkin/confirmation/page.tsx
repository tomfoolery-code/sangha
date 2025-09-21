"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { apiClient } from "@/lib/api-client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Loader2, Sun, Moon, Calendar } from "lucide-react"

export default function CheckinConfirmationPage() {
  const { user, loading: authLoading } = useAuth()
  const searchParams = useSearchParams()
  const router = useRouter()

  const type = (searchParams?.get("type") as "am" | "pm") || null
  const [loading, setLoading] = useState(true)
  const [checkin, setCheckin] = useState<any | null>(null)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
    }
  }, [user, authLoading, router])

  useEffect(() => {
    let mounted = true
    const run = async () => {
      if (!user || !type) return
      const today = new Date().toISOString().split("T")[0]
      const res = await apiClient.getCheckins({ date: today, type })
      if (mounted) {
        setCheckin((res as any).data?.[0] ?? null)
        setLoading(false)
      }
    }
    run()
    return () => { mounted = false }
  }, [user, type])

  const title = type === "am" ? "Morning Check-in" : "Evening Check-in"
  const icon = type === "am" ? <Sun className="h-5 w-5 text-yellow-600" /> : <Moon className="h-5 w-5 text-indigo-600" />
  const dateLabel = useMemo(() => new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" }), [])

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>
    )
  }

  if (!type) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-sm text-gray-600">Missing type. <Button variant="link" onClick={() => router.push("/checkin")}>Go back</Button></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {icon}
              <h1 className="text-xl font-bold text-gray-900">Check-in Confirmation</h1>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <Calendar className="h-4 w-4" /> {dateLabel}
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">{icon} {title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {!checkin ? (
                <div className="text-center py-8">
                  <div className="text-gray-600 mb-4">No check-in found for today.</div>
                  <Button onClick={() => router.push("/dashboard")}>Back to Dashboard</Button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* MEPSS Ratings */}
                  <div>
                    <h3 className="text-sm font-medium text-gray-900 mb-3">Your Ratings</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      <div className="text-center">
                        <Badge variant="secondary" className="w-full justify-center py-2">Mental: {checkin.mental_rating}</Badge>
                      </div>
                      <div className="text-center">
                        <Badge variant="secondary" className="w-full justify-center py-2">Emotional: {checkin.emotional_rating}</Badge>
                      </div>
                      <div className="text-center">
                        <Badge variant="secondary" className="w-full justify-center py-2">Physical: {checkin.physical_rating}</Badge>
                      </div>
                      <div className="text-center">
                        <Badge variant="secondary" className="w-full justify-center py-2">Social: {checkin.social_rating}</Badge>
                      </div>
                      <div className="text-center">
                        <Badge variant="secondary" className="w-full justify-center py-2">Spiritual: {checkin.spiritual_rating}</Badge>
                      </div>
                    </div>
                  </div>

                  {/* Notes */}
                  {(checkin.mental_note || checkin.emotional_note || checkin.physical_note || checkin.social_note || checkin.spiritual_note) && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 mb-3">Your Notes</h3>
                      <div className="space-y-3">
                        {checkin.mental_note && (
                          <div className="bg-gray-50 p-3 rounded-lg">
                            <div className="text-xs font-medium text-gray-600 mb-1">Mental:</div>
                            <div className="text-sm text-gray-800">{checkin.mental_note}</div>
                          </div>
                        )}
                        {checkin.emotional_note && (
                          <div className="bg-gray-50 p-3 rounded-lg">
                            <div className="text-xs font-medium text-gray-600 mb-1">Emotional:</div>
                            <div className="text-sm text-gray-800">{checkin.emotional_note}</div>
                          </div>
                        )}
                        {checkin.physical_note && (
                          <div className="bg-gray-50 p-3 rounded-lg">
                            <div className="text-xs font-medium text-gray-600 mb-1">Physical:</div>
                            <div className="text-sm text-gray-800">{checkin.physical_note}</div>
                          </div>
                        )}
                        {checkin.social_note && (
                          <div className="bg-gray-50 p-3 rounded-lg">
                            <div className="text-xs font-medium text-gray-600 mb-1">Social:</div>
                            <div className="text-sm text-gray-800">{checkin.social_note}</div>
                          </div>
                        )}
                        {checkin.spiritual_note && (
                          <div className="bg-gray-50 p-3 rounded-lg">
                            <div className="text-xs font-medium text-gray-600 mb-1">Spiritual:</div>
                            <div className="text-sm text-gray-800">{checkin.spiritual_note}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Journal Entry */}
                  {checkin.journal_entry && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-900 mb-3">Journal Entry</h3>
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="text-sm text-gray-800 whitespace-pre-wrap">{checkin.journal_entry}</div>
                      </div>
                    </div>
                  )}

                  {/* Gratitude & Learning */}
                  {(checkin.gratitude || checkin.learning) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {checkin.gratitude && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-900 mb-3">Gratitude</h3>
                          <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
                            <div className="text-sm text-gray-800">{checkin.gratitude}</div>
                          </div>
                        </div>
                      )}
                      {checkin.learning && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-900 mb-3">Learning</h3>
                          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                            <div className="text-sm text-gray-800">{checkin.learning}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Timestamp */}
                  <div className="text-center pt-4 border-t">
                    <div className="text-xs text-gray-500">
                      Completed at {new Date(checkin.created_at).toLocaleString()}
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-4 flex justify-between gap-3">
                <Button variant="outline" onClick={() => router.push("/dashboard")}>
                  Back to Dashboard
                </Button>
                {checkin && (
                  <Button onClick={() => router.push(`/checkin?type=${type}&edit=true`)}>
                    Edit Check-in
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

