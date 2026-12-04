"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"

const ROUTES = new Set(["/", "/exam-practice", "/study-resources", "/admission", "/accommodation", "/talk", "/news"])
const PROMPT_KEY = "tobix_optional_email_prompt_v1"
const PREFERENCES = "/api/email/preferences"
const SESSION_SEEN_KEY = "tobix_site_prompt_seen_v1"
const CBT_OPT_IN = { intent: "prompt_cbt_opt_in", opted_in: true, cbt_updates: true }

export function EmailOptInPrompt() {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const [cbtSelected, setCbtSelected] = useState(true)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState("")
  const inFlight = useRef(false)

  useEffect(() => {
    setOpen(false)
    if (!path || !ROUTES.has(path)) return
    const abort = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        if (document.visibilityState !== "visible" || localStorage.getItem(PROMPT_KEY) || sessionStorage.getItem(SESSION_SEEN_KEY) || document.querySelector('[role="dialog"], dialog[open]')) return
        const response = await fetch(PREFERENCES, { cache: "no-store", signal: abort.signal })
        if (!response.ok) return // Signed-out visitors are not prompted to create an account.
        const { preferences } = await response.json()
        if (!preferences || preferences.consent_source) return
        if (abort.signal.aborted || document.visibilityState !== "visible" ||
          localStorage.getItem(PROMPT_KEY) || sessionStorage.getItem(SESSION_SEEN_KEY) || document.querySelector('[role="dialog"], dialog[open]')) return
        sessionStorage.setItem(SESSION_SEEN_KEY, "email")
        setOpen(true)
      } catch {
        // A failed request or unavailable local storage must not block the site.
      }
    }, 4500)
    return () => { window.clearTimeout(timer); abort.abort() }
  }, [path])

  function rememberChoice() {
    try { localStorage.setItem(PROMPT_KEY, "dismissed") } catch {}
  }

  function dismiss() {
    setOpen(false)
    rememberChoice()
  }

  async function subscribe() {
    if (inFlight.current || !cbtSelected) return
    inFlight.current = true
    setBusy(true)
    setError("")
    try {
      const response = await fetch(PREFERENCES, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(CBT_OPT_IN),
      })
      if (!response.ok) {
        setError(response.status === 401 ? "Your session expired. Sign in under Email preferences to subscribe." : "We couldn't save your preferences. Please try again.")
        return
      }
      rememberChoice()
      setDone(true)
    } catch {
      setError("We couldn't save your preferences. Please try again.")
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  if (!path || !ROUTES.has(path)) return null
  return (
    <Dialog open={open} onOpenChange={value => { if (!value) dismiss() }}>
      <DialogContent id="tobix-email-opt-in" className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl p-5 sm:p-6">
        <div className="space-y-2 pr-5">
          <DialogTitle>{done ? "You're subscribed" : "Get TobixFuoye email updates"}</DialogTitle>
          <DialogDescription>
            {done ? "You can change your choices any time in Email preferences." : "Choose whether you want TobixFuoye to email you. You can unsubscribe at any time."}
          </DialogDescription>
        </div>
        {done ? <button type="button" className="min-h-11 rounded-lg border px-3 text-sm font-semibold" onClick={dismiss}>Done</button> : <>
          <label className="flex min-h-11 items-center gap-3 rounded-lg border px-3 text-sm font-semibold">
            <input type="checkbox" checked={cbtSelected} disabled={busy} onChange={event => setCbtSelected(event.target.checked)} className="h-4 w-4 accent-cyan-600" />
            CBT practice and study updates
          </label>
          <p className="text-xs text-muted-foreground">Selecting a topic does not subscribe you. Click Opt in to confirm.</p>
          <div className="grid gap-2">
            <button type="button" disabled={busy || !cbtSelected} onClick={() => void subscribe()} className="min-h-11 rounded-lg bg-cyan-600 px-3 text-sm font-semibold text-white disabled:opacity-60">
              {busy ? "Saving…" : "Opt in to CBT emails"}
            </button>
            <Link href="/notification-preferences" onClick={dismiss} className="flex min-h-11 items-center justify-center rounded-lg border px-3 text-sm font-semibold">
              Choose which emails to get
            </Link>
            <button type="button" onClick={dismiss} className="min-h-11 rounded-lg px-3 text-sm font-semibold text-muted-foreground hover:text-foreground">No thanks</button>
          </div>
          {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        </>}
      </DialogContent>
    </Dialog>
  )
}
