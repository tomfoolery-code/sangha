"use client"

import React, { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Loader2, Trash2, Database, RefreshCcw } from "lucide-react"

export default function AdminToolsPage() {
  const [token, setToken] = useState("")
  const [busy, setBusy] = useState<string | null>(null)
  const [log, setLog] = useState("")

  async function call(path: string) {
    setBusy(path)
    setLog("")
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "x-admin-token": token } : {}),
        },
      })
      const data = await res.json().catch(() => ({}))
      setLog(JSON.stringify({ status: res.status, data }, null, 2))
    } catch (err: any) {
      setLog(`Request failed: ${err?.message || String(err)}`)
    } finally {
      setBusy(null)
    }
  }

  const onWipe = async () => {
    if (!confirm("This will permanently delete ALL application data. Are you absolutely sure?")) return
    if (!confirm("Final confirmation: Wipe all data now?")) return
    await call("/api/admin/wipe")
  }

  const onSeed = async () => {
    await call("/api/admin/seed")
  }

  const onReset = async () => {
    if (!confirm("Reset database to baseline? This will wipe and reseed.")) return
    await call("/api/admin/reset")
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b bg-white">
        <div className="container mx-auto px-4 py-4 flex items-center gap-3">
          <Database className="h-5 w-5 text-indigo-600" />
          <h1 className="text-xl font-bold">Admin Tools</h1>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-3xl space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Authorization</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm text-gray-600">
              Provide the admin API token if required (prod). In local/dev, the token is optional.
            </p>
            <Input placeholder="ADMIN_API_TOKEN" value={token} onChange={(e) => setToken(e.target.value)} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Danger Zone</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-3">
              <Button variant="destructive" onClick={onWipe} disabled={!!busy}>
                {busy === "/api/admin/wipe" ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" />Wiping...</>) : (<><Trash2 className="h-4 w-4 mr-2" />Delete ALL Data</>)}
              </Button>
              <Button onClick={onSeed} disabled={!!busy}>
                {busy === "/api/admin/seed" ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" />Seeding...</>) : (<><RefreshCcw className="h-4 w-4 mr-2" />Seed Base Data</>)}
              </Button>
              <Button variant="secondary" onClick={onReset} disabled={!!busy}>
                {busy === "/api/admin/reset" ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" />Resetting...</>) : (<>Reset to Baseline</>)}
              </Button>
            </div>
            <p className="text-xs text-gray-500">
              Seed creates Facility: "Top of the World Ranch" and Group: "Matterdaddies" linked to that facility.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Result</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea value={log} onChange={() => {}} className="min-h-[200px] font-mono text-xs" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

