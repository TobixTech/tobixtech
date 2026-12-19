"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { EmailGateModal } from "@/components/email-gate-modal"

type Listing = { id: string; title: string; location: string | null; annualRent: number }
type Match = { id: string; label: string }
type Pending = { matchId: string; listingId: string; title: string; annualRent: number }
type Consent = { annualRent: number; youAgreed: boolean; roommateAgreed: boolean }
type Status = { state: "submitted" | "issued"; bookingPath?: string; shareRent?: number; paymentAvailable?: boolean }
const BASE = "/api/accommodation/roommate"
const card = "rounded-2xl border border-border bg-card p-5"
const button = "min-h-11 rounded-lg border border-border px-4 py-2 text-sm font-semibold disabled:opacity-50"
const primary = button + " bg-cyan-400 text-slate-950"
const bookingPath = /^\/booking\/TBX-[A-Z0-9]{4,6}-[12]$/
const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 })
const errorText = (error: unknown) => error instanceof Error ? error.message : "Please try again."

async function requestJson(path: string, init?: RequestInit, allowMissing = false) {
  const response = await fetch(path, { cache: "no-store", ...init })
  if (allowMissing && response.status === 404) return null
  const result = await response.json().catch(() => null)
  if (!response.ok || !result) {
    throw new Error(result?.error || "Shared booking is temporarily unavailable. Please try again.")
  }
  return result
}

const jsonPost = (body: object): RequestInit => ({
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
})

export function SharedBookingSignIn() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  return <section className={card}>
    <p className="mb-3 text-sm">Sign in with the same verified student account you use in UniBix.</p>
    <button type="button" className={primary} onClick={() => setOpen(true)}>Verify my student email</button>
    {open && <EmailGateModal context="booking" onComplete={() => { setOpen(false); router.refresh() }} />}
  </section>
}

function OwnStatus({ status }: { status: Status | null }) {
  if (!status) return null
  if (status.state === "submitted") {
    return <p className="text-sm">Your request is submitted. Your roommate must also submit before staff can review both. No payment is due yet.</p>
  }
  return <div className="grid gap-2 text-sm">
    <p>{typeof status.shareRent === "number" ? `Your rent share: ${naira.format(status.shareRent)} before fees.` : "Your personal booking is ready."}</p>
    <p>{status.paymentAvailable ? "Your booking is ready for payment review." : "Payment is not currently available for this slot."}</p>
    {status.bookingPath && bookingPath.test(status.bookingPath) &&
      <Link className="w-fit font-semibold text-cyan-400 underline underline-offset-4" href={status.bookingPath}>Open my booking</Link>}
  </div>
}

function statusPath(matchId: string, listingId: string) {
  return `${BASE}/shared-intake?${new URLSearchParams({ matchId, accommodationId: listingId })}`
}

function BookingForm({ matchId, listing }: { matchId: string; listing: Listing }) {
  const [consent, setConsent] = useState<Consent | null>(null)
  const [status, setStatus] = useState<Status | null>(null)
  const [sessionId, setSessionId] = useState("")
  const [photoReady, setPhotoReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [replacePhoto, setReplacePhoto] = useState(false)
  const [error, setError] = useState("")
  const fields = { matchId, accommodationId: listing.id }
  const storageKey = `tobix:shared-booking:${matchId}:${listing.id}`
  const bothAgreed = consent?.annualRent === listing.annualRent && consent.youAgreed && consent.roommateAgreed

  async function refresh() {
    const myStatus = await requestJson(statusPath(matchId, listing.id), undefined, true)
    setStatus(myStatus)
    if (myStatus?.state === "issued") return
    const current = await requestJson(`${BASE}/listing-consent`, jsonPost({ ...fields, action: "status" }))
    setConsent(current)
  }

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError("")
    try { await action() } catch (error) { setError(errorText(error)) }
    finally { setBusy(false) }
  }

  useEffect(() => {
    let active = true
    setBusy(true)
    void (async () => {
      try {
        const myStatus = await requestJson(statusPath(matchId, listing.id), undefined, true)
        if (!active) return
        setStatus(myStatus)
        if (myStatus?.state === "issued") return
        const current = await requestJson(`${BASE}/listing-consent`, jsonPost({ matchId, accommodationId: listing.id, action: "status" }))
        if (!active) return
        setConsent(current)
        let previous: string | null = null
        try { previous = sessionStorage.getItem(storageKey) } catch { /* Optional resume on this device. */ }
        if (!previous || current.annualRent !== listing.annualRent || !current.youAgreed || !current.roommateAgreed) return
        const saved = await requestJson("/api/accommodation/manual-booking/session", jsonPost({
          accommodationId: listing.id, sessionId: previous,
        }))
        if (!active) return
        setSessionId(saved.sessionId)
        setPhotoReady(typeof saved.photoUrl === "string" && saved.photoUrl.length > 0)
        try { sessionStorage.setItem(storageKey, saved.sessionId) } catch { /* Optional. */ }
      } catch (error) {
        if (active) setError(errorText(error))
      } finally {
        if (active) setBusy(false)
      }
    })()
    return () => { active = false }
  }, [matchId, listing.id, listing.annualRent, storageKey])

  async function consentAction(action: "agree" | "withdraw") {
    if (action === "withdraw" && !window.confirm("Withdraw your consent? Staff cannot issue a new booking until you both agree again.")) return
    await requestJson(`${BASE}/listing-consent`, jsonPost({ ...fields, action, annualRent: listing.annualRent }))
    await refresh()
  }

  async function upload(file: File) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 4 * 1024 * 1024 || file.size < 1) {
      throw new Error("Choose a JPEG, PNG, or WebP photo no larger than 4 MB.")
    }
    let current = sessionId
    if (!current) {
      let previous: string | null = null
      try { previous = sessionStorage.getItem(storageKey) } catch { /* Optional. */ }
      const started = await requestJson("/api/accommodation/manual-booking/session", jsonPost({
        accommodationId: listing.id, sessionId: previous,
      }))
      if (typeof started.sessionId !== "string") throw new Error("Could not prepare your booking.")
      current = started.sessionId
      setSessionId(current)
      try { sessionStorage.setItem(storageKey, current) } catch { /* This tab can still finish. */ }
    }
    const form = new FormData()
    form.append("file", file)
    form.append("sessionId", current)
    form.append("accommodationId", listing.id)
    await requestJson("/api/accommodation/upload-verification", { method: "POST", body: form })
    setPhotoReady(true)
  }

  if (status?.state === "issued") return <section className={card}><OwnStatus status={status} /></section>
  const staleRent = !!consent && consent.annualRent !== listing.annualRent
  return <section className={card + " grid gap-4"} aria-label="Shared booking steps">
    <div>
      <h2 className="text-lg font-semibold">{listing.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{naira.format(listing.annualRent)} total annual rent, before fees.</p>
    </div>
    <div aria-live="polite" className="grid gap-1 text-sm">
      <p>{consent?.youAgreed ? "You have agreed to the rent." : "You have not agreed yet."}</p>
      <p>{consent?.roommateAgreed ? "Your roommate has agreed to the rent." : "Waiting for your roommate to agree separately."}</p>
    </div>
    {staleRent && <p role="alert" className="text-sm text-amber-500">The advertised rent changed. Reload the page and review the new amount.</p>}
    <div className="flex flex-wrap gap-2">
      {consent?.youAgreed
        ? <button type="button" className={button} disabled={busy} onClick={() => void run(() => consentAction("withdraw"))}>Withdraw my consent</button>
        : <button type="button" className={primary} disabled={busy || !consent || staleRent} onClick={() => void run(() => consentAction("agree"))}>
          Agree to {naira.format(listing.annualRent)} total rent
        </button>}
      <button type="button" className={button} disabled={busy} onClick={() => void run(refresh)}>Refresh status</button>
    </div>
    {bothAgreed && status?.state === "submitted" && !replacePhoto &&
      <button type="button" className={button + " w-fit"} disabled={busy} onClick={() => setReplacePhoto(true)}>Update my photo and resubmit</button>}
    {bothAgreed && (!status || replacePhoto) && <div className="grid gap-3 rounded-xl border border-border p-4">
      <label className="grid gap-2 text-sm font-medium">
        {photoReady ? "Private verification photo uploaded. Replace if needed." : "Upload your private verification photo"}
        <input type="file" className="w-full text-sm" accept="image/jpeg,image/png,image/webp" disabled={busy}
          onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) void run(() => upload(file)) }} />
      </label>
      <button type="button" className={primary} disabled={busy || !photoReady || !sessionId}
        onClick={() => void run(async () => {
          const result = await requestJson(`${BASE}/shared-intake`, jsonPost({
            ...fields, sessionId, annualRent: listing.annualRent, confirm: true,
          }))
          setStatus(result)
          setReplacePhoto(false)
        })}>Submit for staff review</button>
    </div>}
    {busy && <p role="status" className="text-sm text-muted-foreground">Updating your booking request…</p>}
    {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
    <OwnStatus status={status} />
  </section>
}

function PreviousSubmission({ entry }: { entry: Pending }) {
  const [status, setStatus] = useState<Status | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  return <div className="grid gap-2 rounded-xl border border-border p-4">
    <p className="text-sm font-semibold">{entry.title}</p>
    <button type="button" className={button + " w-fit"} disabled={busy} onClick={async () => {
      setBusy(true); setError("")
      try { setStatus(await requestJson(statusPath(entry.matchId, entry.listingId))) }
      catch (error) { setError(errorText(error)) }
      finally { setBusy(false) }
    }}>{busy ? "Checking…" : "Check my booking"}</button>
    {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
    <OwnStatus status={status} />
  </div>
}

export default function SharedBookingClient({ matches, listings, submitted, initialListing }: {
  matches: Match[]; listings: Listing[]; submitted: Pending[]; initialListing: string
}) {
  const [matchId, setMatchId] = useState(matches[0]?.id ?? "")
  const [listingId, setListingId] = useState(() => listings.some(row => row.id === initialListing) ? initialListing : "")
  const listing = listings.find(row => row.id === listingId)
  return <div className="grid gap-5">
    {!matches.length ? <p className={card + " text-sm"}>No accepted verified match yet. Open Roommates in UniBix, accept a match, then come back.</p>
      : !listings.length ? <p className={card + " text-sm"}>No shared listings are available right now.</p>
      : <section className={card + " grid gap-4 sm:grid-cols-2"} aria-label="Choose shared booking">
        <label className="grid gap-2 text-sm font-medium">Verified match
          <select className="min-h-11 rounded-lg border border-border bg-background p-2" value={matchId} onChange={event => setMatchId(event.target.value)}>
            {matches.map(match => <option key={match.id} value={match.id}>{match.label}</option>)}
          </select>
        </label>
        <label className="grid gap-2 text-sm font-medium">Shared listing
          <select className="min-h-11 w-full rounded-lg border border-border bg-background p-2" value={listingId} onChange={event => setListingId(event.target.value)}>
            <option value="">Choose a listing</option>
            {listings.map(row => <option key={row.id} value={row.id}>{row.title}{row.location ? ` · ${row.location}` : ""}</option>)}
          </select>
        </label>
      </section>}
    {matches.some(row => row.id === matchId) && listing && <BookingForm key={`${matchId}:${listing.id}`} matchId={matchId} listing={listing} />}
    {submitted.some(row => row.matchId !== matchId || row.listingId !== listingId) && <section className={card + " grid gap-3"}>
      <h2 className="font-semibold">Your previous requests</h2>
      {submitted.filter(row => row.matchId !== matchId || row.listingId !== listingId)
        .map(row => <PreviousSubmission key={`${row.matchId}:${row.listingId}`} entry={row} />)}
    </section>}
  </div>
}
