"use client"

import * as Dialog from "@radix-ui/react-dialog"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowRight, Check, Gift, Loader2, LockKeyhole, Mail, X } from "lucide-react"
import { type FormEvent, useEffect, useRef, useState } from "react"
import { createClient } from "@/lib/supabase/client"

const endpoint = "/api/drops"
const awardIdPattern = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i
const allowedStatuses = ["assigned", "claimed", "fulfilled"] as const
const kindLabels = { delivery: "Delivery", cash: "Cash award", airtime: "Airtime", data: "Mobile data", sponsored: "Sponsored gift" } as const
type Kind = keyof typeof kindLabels
type AwardStatus = typeof allowedStatuses[number]
type Award = {
  id: string
  title: string
  description: string | null
  kind: Kind
  image_url: string | null
  sponsor: string | null
  status: AwardStatus
}
type Identity = string | null | undefined

const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600 disabled:cursor-not-allowed disabled:opacity-60"
const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600 disabled:opacity-60"
const input = "min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-base text-foreground outline-none focus-visible:border-cyan-600 focus-visible:ring-2 focus-visible:ring-cyan-500/20 disabled:opacity-60"

function parseAward(value: unknown): Award | null {
  if (value === null) return null
  if (!value || typeof value !== "object") throw new Error("Invalid award")
  const record = value as Record<string, unknown>
  if (typeof record.id !== "string" || !awardIdPattern.test(record.id) ||
      typeof record.title !== "string" || !record.title.trim() ||
      typeof record.kind !== "string" || !Object.prototype.hasOwnProperty.call(kindLabels, record.kind) ||
      typeof record.status !== "string" || !allowedStatuses.includes(record.status as AwardStatus)) {
    throw new Error("Invalid award")
  }
  return {
    id: record.id,
    title: record.title,
    kind: record.kind as Kind,
    status: record.status as AwardStatus,
    description: typeof record.description === "string" ? record.description : null,
    image_url: typeof record.image_url === "string" ? record.image_url : null,
    sponsor: typeof record.sponsor === "string" ? record.sponsor : null,
  }
}

async function getAward(awardId: string | null, signal: AbortSignal): Promise<Award | null> {
  const url = awardId ? `${endpoint}?award=${encodeURIComponent(awardId)}` : endpoint
  const response = await fetch(url, { credentials: "same-origin", cache: "no-store", signal })
  if (!response.ok) throw new DropsError(response.status)
  const result = await response.json()
  const award = parseAward(result?.award)
  // Explicit email links must not accidentally open a different gift.
  return awardId && award?.id.toLowerCase() !== awardId.toLowerCase() ? null : award
}

class DropsError extends Error {
  constructor(readonly status: number) { super("Drops request failed") }
}

function useDropsIdentity() {
  const [identity, setIdentity] = useState<Identity>(undefined)
  useEffect(() => {
    let active = true
    let sawAuthEvent = false
    const client = createClient()
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      sawAuthEvent = true
      if (active) setIdentity(session?.user.email_confirmed_at && !session.user.is_anonymous ? session.user.id : null)
    })
    void client.auth.getSession().then(({ data: current }) => {
      if (active && !sawAuthEvent) {
        const user = current.session?.user
        setIdentity(user?.email_confirmed_at && !user.is_anonymous ? user.id : null)
      }
    }).catch(() => {
      if (active && !sawAuthEvent) setIdentity(null)
    })
    return () => { active = false; data.subscription.unsubscribe() }
  }, [])
  return [identity, setIdentity] as const
}

function imageSource(value: string | null): string | null {
  if (!value) return null
  if (/^\/(?![/\\])/.test(value) && !value.includes("\\") && !/[\r\n]/.test(value)) return value
  try {
    const url = new URL(value)
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null
  } catch {
    return null
  }
}

function AwardArt({ source, compact = false }: { source: string | null; compact?: boolean }) {
  const url = imageSource(source)
  const [failed, setFailed] = useState<string | null>(null)
  const size = compact ? "h-36 sm:h-44" : "h-44 sm:h-56"
  return (
    <div className={`relative grid w-full place-items-center overflow-hidden rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/15 via-cyan-400/5 to-slate-900/10 ${size}`}>
      {url && failed !== url
        ? <img src={url} alt="" loading="eager" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(url)} className="h-full min-h-0 w-full object-contain p-2" />
        : <div aria-hidden="true" className="grid size-18 place-items-center rounded-2xl border border-cyan-300/35 bg-cyan-400/15 text-cyan-700 dark:text-cyan-300"><Gift className="size-9" strokeWidth={1.55} /></div>}
    </div>
  )
}

function AwardDetails({ award }: { award: Award }) {
  return (
    <div className="mt-4 min-w-0 space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full border border-cyan-500/30 bg-cyan-400/10 px-2.5 py-1 font-semibold text-cyan-800 dark:text-cyan-200">{kindLabels[award.kind]}</span>
        {award.sponsor && <span className="min-w-0 break-words text-muted-foreground">Sponsored by <strong className="font-semibold text-foreground">{award.sponsor}</strong></span>}
      </div>
      {award.description && <p className="whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">{award.description}</p>}
    </div>
  )
}

function interruptible(pathname: string | null) {
  if (!pathname || /^\/(?:admin|auth|login|sign-in|register|drops|booking|payment|payments|checkout|contact|review-support)(?:\/|$)/i.test(pathname)) return false
  if (/^\/exam-practice\/(?:exams|test|start|result|review|support)(?:\/|$)/i.test(pathname)) return false
  return !/^\/exam-practice\/[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}(?:\/|$)/i.test(pathname)
}

/** An account-scoped award notice, shown only after a signed-in session and server read. */
export function DropNotification() {
  const pathname = usePathname()
  const [identity] = useDropsIdentity()
  const [active, setActive] = useState<{ owner: string; route: string; award: Award } | null>(null)
  const seen = useRef(new Set<string>())
  const previousFocus = useRef<HTMLElement | null>(null)
  const checked = useRef<{ owner: string; at: number } | null>(null)

  useEffect(() => {
    if (!identity || !pathname || !interruptible(pathname)) return
    const controller = new AbortController()
    let attentionTimer: number | undefined
    let requestRunning = false
    let fetchTimer: number | undefined

    const show = (award: Award, retries: number) => {
      if (controller.signal.aborted || document.visibilityState !== "visible" ||
          seen.current.has(`${identity}:${award.id}`)) return
      if (document.querySelector('[role="dialog"], [role="alertdialog"], dialog[open]')) {
        if (retries > 0) attentionTimer = window.setTimeout(() => show(award, retries - 1), 1100)
        return
      }
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      seen.current.add(`${identity}:${award.id}`)
      setActive({ owner: identity, route: pathname, award })
    }
    const check = async (routeVisit = false) => {
      if (controller.signal.aborted || requestRunning || document.visibilityState !== "visible") return
      const last = checked.current
      if (last?.owner === identity && Date.now() - last.at < (routeVisit ? 15_000 : 45_000)) return
      checked.current = { owner: identity, at: Date.now() }
      requestRunning = true
      try {
        const award = await getAward(null, controller.signal)
        if (award?.status === "assigned") show(award, 4)
      } catch { /* The signed-in inbox remains available if the passive read fails. */ }
      finally { requestRunning = false }
    }
    const visible = () => { if (document.visibilityState === "visible") void check() }
    fetchTimer = window.setTimeout(() => void check(true), 1200)
    document.addEventListener("visibilitychange", visible)
    window.addEventListener("pageshow", visible)
    return () => {
      controller.abort()
      window.clearTimeout(fetchTimer)
      window.clearTimeout(attentionTimer)
      document.removeEventListener("visibilitychange", visible)
      window.removeEventListener("pageshow", visible)
    }
  }, [identity, pathname])

  if (!active || active.owner !== identity || active.route !== pathname || !interruptible(pathname)) return null
  const award = active.award
  const close = () => setActive(null)
  return (
    <Dialog.Root open onOpenChange={value => { if (!value) close() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[105] bg-slate-950/65" />
        <Dialog.Content onCloseAutoFocus={event => {
          const focus = previousFocus.current
          previousFocus.current = null
          if (focus?.isConnected) { event.preventDefault(); focus.focus({ preventScroll: true }) }
        }} style={{ transform: "translate(-50%, -50%)" }} className="tobix-drops-dialog fixed left-1/2 top-1/2 z-[106] max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-[27rem] overflow-y-auto overscroll-contain rounded-3xl border border-cyan-500/25 bg-card p-4 text-card-foreground shadow-2xl outline-none sm:max-h-[85dvh] sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="flex min-w-0 items-center gap-2 text-xs font-bold uppercase tracking-widest text-cyan-800 dark:text-cyan-200"><Gift aria-hidden="true" className="size-4 shrink-0" /> TobixFuoye Drops</p>
            <Dialog.Close className="grid size-11 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-600" aria-label="Close Drop notification"><X className="size-5" /></Dialog.Close>
          </div>
          <AwardArt source={award.image_url} compact />
          <div className="pt-4">
            <Dialog.Title className="break-words text-xl font-semibold tracking-tight sm:text-2xl">{award.title}</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-muted-foreground">You’ve received a Drop on TobixFuoye.</Dialog.Description>
            <AwardDetails award={award} />
          </div>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Dialog.Close className={secondary}>Not now</Dialog.Close>
            <Link href={`/drops?award=${encodeURIComponent(award.id)}`} onClick={() => { previousFocus.current = null; close() }} className={button}>View and claim <ArrowRight aria-hidden="true" className="size-4" /></Link>
          </div>
          <style jsx global>{`
            @keyframes tobix-drop-entrance {
              from { transform: translate(-50%, calc(-50% + 9px)) scale(.965); opacity: 0; }
              72% { transform: translate(-50%, calc(-50% - 2px)) scale(1.008); opacity: 1; }
              to { transform: translate(-50%, -50%) scale(1); opacity: 1; }
            }
            @media (prefers-reduced-motion: no-preference) {
              .tobix-drops-dialog[data-state="open"] { animation: tobix-drop-entrance 340ms cubic-bezier(.18,.7,.28,1) both; }
            }
          `}</style>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function DropsSignIn({ awardId, onVerified }: { awardId: string | null; onVerified: (id: string) => void }) {
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [codeSent, setCodeSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const working = useRef(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (working.current) return
    working.current = true
    setBusy(true)
    setError("")
    const emailAddress = email.trim().toLowerCase()
    const supabase = createClient()
    try {
      if (codeSent) {
        const { data, error: otpError } = await supabase.auth.verifyOtp({ email: emailAddress, token: code.trim(), type: "email" })
        if (otpError || !data.session?.user.id) {
          setError("That code could not be verified. Check it or request a new code.")
          return
        }
        onVerified(data.session.user.id)
        return
      }
      const callback = new URL("/auth/callback", window.location.origin)
      callback.searchParams.set("next", awardId ? `/drops?award=${encodeURIComponent(awardId)}` : "/drops")
      // This is sign-in to an existing student account, not account creation.
      const { error: sendError } = await supabase.auth.signInWithOtp({ email: emailAddress, options: { shouldCreateUser: false, emailRedirectTo: callback.href } })
      if (sendError?.status === 429) { setError("Please wait before requesting another code."); return }
      // Present the same response for existing and unknown addresses.
      setCodeSent(true)
    } catch {
      setError("Sign-in is unavailable right now. Please try again.")
    } finally {
      working.current = false
      setBusy(false)
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-6" aria-labelledby="drops-sign-in">
      <div className="mb-4 flex items-center gap-2">
        <Mail aria-hidden="true" className="size-5 text-cyan-700 dark:text-cyan-300" />
        <h2 id="drops-sign-in" className="text-lg font-semibold">Sign in to see your Drops</h2>
      </div>
      {codeSent
        ? <p className="mb-4 text-sm leading-relaxed text-muted-foreground">If this email belongs to an existing TobixFuoye account, you’ll receive a sign-in code. Enter it here. If the email includes a sign-in link instead, open it in this browser.</p>
        : <p className="mb-4 text-sm leading-relaxed text-muted-foreground">Use the email on your TobixFuoye account. Only the recipient can see or claim an award.</p>}
      <form method="post" className="space-y-4" onSubmit={submit}>
        <label className="block space-y-1.5 text-sm font-medium">
          <span>Email address</span>
          <input className={input} type="email" autoComplete="email" autoCapitalize="none" maxLength={254} required value={email} disabled={busy || codeSent} onChange={event => setEmail(event.target.value)} />
        </label>
        {codeSent && (
          <label className="block space-y-1.5 text-sm font-medium">
            <span>Email code</span>
            <input className={input} type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,8}" autoFocus required maxLength={8} value={code} disabled={busy} onChange={event => setCode(event.target.value.replace(/\D/g, ""))} />
          </label>
        )}
        {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={busy} className={button}>{busy && <Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" />}{codeSent ? "Verify and sign in" : "Send a sign-in code"}</button>
          {codeSent && <button type="button" disabled={busy} className={secondary} onClick={() => { setCodeSent(false); setCode(""); setError("") }}>Change email or resend</button>}
        </div>
      </form>
    </section>
  )
}

const claimCopy: Record<Kind, string> = {
  delivery: "We use your contact number and delivery address to organise this gift.",
  cash: "We use these account details only to process this award. Never enter a bank password, PIN, card number or one-time code.",
  airtime: "We use this phone number only to send the airtime award.",
  data: "We use this phone number only to send the mobile data award.",
  sponsored: "This gift doesn’t need any extra details from you.",
}

function ClaimForm({ award, onStatus, onUnauthorized, onRefresh }: {
  award: Award
  onStatus: (status: "claimed" | "fulfilled") => void
  onUnauthorized: () => void
  onRefresh: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [needsRefresh, setNeedsRefresh] = useState(false)
  const working = useRef(false)
  const controller = useRef<AbortController | null>(null)
  const firstField = useRef<HTMLInputElement | HTMLButtonElement | null>(null)
  const startButton = useRef<HTMLButtonElement | null>(null)
  const dataFields = award.kind === "delivery" || award.kind === "airtime" || award.kind === "data"

  useEffect(() => () => controller.current?.abort(), [])
  useEffect(() => { if (editing) firstField.current?.focus() }, [editing])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (working.current || needsRefresh) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const payload: Record<string, string> = { award_id: award.id }
    const names = award.kind === "delivery" ? ["phone", "address"]
      : award.kind === "cash" ? ["bank_name", "account_name", "account_number"]
      : dataFields ? ["phone"] : []
    for (const field of names) payload[field] = String(fields.get(field) ?? "").trim()
    if (payload.phone) {
      payload.phone = payload.phone.replace(/[\s()-]/g, "")
      if (!/^\+?[0-9]{10,15}$/.test(payload.phone)) {
        setError("Enter a valid phone number with 10 to 15 digits."); return
      }
    }
    if (!window.confirm("Submit your claim for " + award.title + "? Check your details before continuing.")) return
    working.current = true
    setSubmitting(true)
    setError("")
    const request = new AbortController()
    controller.current = request
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        cache: "no-store",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: request.signal,
      })
      if (!response.ok) throw new DropsError(response.status)
      const result = await response.json()
      const status = result?.award?.status
      if (result?.award?.id !== award.id || (status !== "claimed" && status !== "fulfilled")) throw new DropsError(500)
      form.reset()
      onStatus(status)
    } catch (failure) {
      if (request.signal.aborted) return
      const status = failure instanceof DropsError ? failure.status : 0
      if (status === 401) { form.reset(); onUnauthorized(); return }
      if (status === 503) {
        form.reset()
        setError("The secure claim service is temporarily unavailable. Please try again later.")
      } else if (status === 400 || status === 422) {
        setError("Please check your details and try again.")
      } else if (status === 404 || status === 409) {
        form.reset()
        setNeedsRefresh(true)
        setError("This Drop changed or is no longer available to claim. Refresh the inbox to check its status.")
      } else {
        setNeedsRefresh(true)
        setError("We couldn’t confirm the claim. Check your inbox status before trying again.")
      }
    } finally {
      working.current = false
      if (!request.signal.aborted) setSubmitting(false)
    }
  }

  if (!editing) return <button ref={startButton} type="button" className={`${button} mt-5`} onClick={() => { setEditing(true); setError("") }}>Claim this Drop <ArrowRight aria-hidden="true" className="size-4" /></button>
  return (
    <form method="post" onSubmit={submit} className="mt-5 space-y-4 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-3 sm:p-4" autoComplete="off" aria-label="Claim details">
      <div className="flex items-start gap-2 text-sm text-muted-foreground">
        <LockKeyhole aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-cyan-700 dark:text-cyan-300" />
        <p>{claimCopy[award.kind]}</p>
      </div>
      {dataFields && <label className="block space-y-1.5 text-sm font-medium"><span>Phone number</span><input ref={element => { firstField.current = element }} name="phone" type="tel" inputMode="tel" className={input} required minLength={10} maxLength={40} autoComplete="off" disabled={submitting} /></label>}
      {award.kind === "delivery" && <label className="block space-y-1.5 text-sm font-medium"><span>Delivery address</span><input name="address" className={input} required minLength={6} maxLength={450} autoComplete="off" disabled={submitting} /><span className="block text-xs font-normal text-muted-foreground">Include the street, city and state on one line.</span></label>}
      {award.kind === "cash" && (
        <>
          <label className="block space-y-1.5 text-sm font-medium"><span>Bank name</span><input ref={element => { firstField.current = element }} name="bank_name" className={input} required minLength={2} maxLength={100} autoComplete="off" disabled={submitting} /></label>
          <label className="block space-y-1.5 text-sm font-medium"><span>Account holder</span><input name="account_name" className={input} required minLength={2} maxLength={120} autoComplete="off" disabled={submitting} /></label>
          <label className="block space-y-1.5 text-sm font-medium"><span>Account number</span><input name="account_number" type="text" inputMode="numeric" pattern="[0-9]{10}" minLength={10} maxLength={10} className={input} required autoComplete="off" disabled={submitting} /><span className="block text-xs font-normal text-muted-foreground">Enter your 10-digit account number, not a card number.</span></label>
        </>
      )}
      {error && <p role="alert" className="text-sm leading-snug text-red-700 dark:text-red-300">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button ref={award.kind === "sponsored" ? element => { firstField.current = element } : undefined} type="submit" className={button} disabled={submitting || needsRefresh}>
          {submitting && <Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" />}
          {submitting ? "Submitting…" : "Submit claim"}
        </button>
        {needsRefresh && <button type="button" className={secondary} onClick={onRefresh}>Refresh inbox</button>}
        <button type="button" className={secondary} disabled={submitting} onClick={() => {
          setEditing(false)
          setError("")
          window.requestAnimationFrame(() => startButton.current?.focus())
        }}>Cancel</button>
      </div>
    </form>
  )
}

type InboxResult = { owner: string; award: Award | null; error: string | null }
export function DropsInbox({ awardId, invalidLink = false }: { awardId: string | null; invalidLink?: boolean }) {
  const [identity, setIdentity] = useDropsIdentity()
  const [result, setResult] = useState<InboxResult | null>(null)
  const [retry, setRetry] = useState(0)
  const statusHeading = useRef<HTMLParagraphElement | null>(null)

  useEffect(() => {
    if (!identity || invalidLink) return
    const request = new AbortController()
    void getAward(awardId, request.signal).then(award => {
      if (!request.signal.aborted) setResult({ owner: identity, award, error: null })
    }).catch(error => {
      if (request.signal.aborted) return
      if (error instanceof DropsError && error.status === 401) {
        setIdentity(null)
        setResult(null)
        return
      }
      setResult({
        owner: identity, award: null,
        error: error instanceof DropsError && error.status === 503
          ? "Drops are temporarily unavailable. Please try again later."
          : "We couldn’t load your Drops. Please try again.",
      })
    })
    return () => request.abort()
  }, [identity, awardId, invalidLink, retry, setIdentity])

  if (invalidLink) return <div className="space-y-3 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-6"><p>This Drop link isn’t valid.</p><Link href="/drops" className={secondary}>Open my Drops inbox</Link></div>
  if (identity === null) return <DropsSignIn awardId={awardId} onVerified={setIdentity} />
  if (!identity || result?.owner !== identity) return <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" /> Checking your Drops…</p>
  if (result.error) return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-6">
      <p role="alert" className="text-sm">{result.error}</p>
      <button className={secondary} onClick={() => { setResult(null); setRetry(value => value + 1) }} type="button">Try again</button>
    </div>
  )
  const award = result.award
  if (!award) return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-6">
      <Gift aria-hidden="true" className="size-6 text-cyan-700 dark:text-cyan-300" />
      <h2 className="text-lg font-semibold">{awardId ? "Drop not available to this account" : "No Drops yet"}</h2>
      <p className="text-sm text-muted-foreground">{awardId ? "Check that you’re signed in with the right TobixFuoye account." : "When TobixFuoye awards you a Drop, it will appear here."}</p>
      {awardId
        ? <Link href="/drops" className={secondary}>Open my Drops inbox</Link>
        : <button type="button" className={secondary} onClick={() => { setResult(null); setRetry(value => value + 1) }}>Check again</button>}
    </div>
  )
  return (
    <section className="min-w-0 rounded-3xl border border-cyan-500/20 bg-card p-4 text-card-foreground shadow-sm sm:p-6" aria-labelledby="drop-award-title">
      <AwardArt source={award.image_url} />
      <div className="mt-4">
        <h2 id="drop-award-title" className="break-words text-xl font-semibold tracking-tight sm:text-2xl">{award.title}</h2>
        <AwardDetails award={award} />
      </div>
      {award.status === "assigned"
        ? <ClaimForm key={`${identity}:${award.id}`} award={award}
            onRefresh={() => { setResult(null); setRetry(value => value + 1) }}
            onUnauthorized={() => { setIdentity(null); setResult(null) }}
            onStatus={status => {
              setResult({ owner: identity, award: { ...award, status }, error: null })
              window.requestAnimationFrame(() => statusHeading.current?.focus())
            }} />
        : <div className="mt-5 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-3.5">
            <p ref={statusHeading} tabIndex={-1} role="status" className="flex items-center gap-2 text-sm font-semibold text-foreground"><Check aria-hidden="true" className="size-4 shrink-0 text-cyan-700 dark:text-cyan-300" />{award.status === "fulfilled" ? "Drop fulfilled" : "Claim received"}</p>
            <p className="mt-1 text-sm text-muted-foreground">{award.status === "fulfilled" ? "This award has been marked fulfilled." : "Your claim has been submitted for fulfilment."}</p>
          </div>}
    </section>
  )
}
