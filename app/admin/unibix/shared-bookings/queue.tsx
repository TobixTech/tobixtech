"use client"
import { useCallback, useEffect, useState, type FormEvent } from "react"

type Row = { match_id: string; accommodation_id: string; listing_name: string; rent_amount: number; submitted_at: string }
type Evidence = { evidenceRevision: string }
type Review = { matchId: string; accommodationId: string; annualRent: number; requester: Evidence; recipient: Evidence }
const approval = "/api/admin/unibix/shared-booking-approval"
const formatter = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 })

export default function SharedBookingQueue({ issuanceEnabled }: { issuanceEnabled: boolean }) {
  const [rows,setRows] = useState<Row[]>([])
  const [review,setReview] = useState<Review|null>(null)
  const [error,setError] = useState("")
  const [notice,setNotice] = useState("")
  const [busy,setBusy] = useState(false)
  const refresh = useCallback(async () => {
    const r = await fetch("/api/admin/unibix/shared-booking-intake", { cache: "no-store" })
    if (!r.ok) throw Error("Could not load the shared booking queue.")
    const value = await r.json()
    setRows(value.items ?? [])
  },[])
  useEffect(() => { refresh().catch(e => setError(e.message)) },[refresh])

  async function openReview(row: Row) {
    setBusy(true); setError(""); setNotice(""); setReview(null)
    try {
      const params = new URLSearchParams({ matchId: row.match_id, accommodationId: row.accommodation_id })
      const r = await fetch(approval+"?"+params, { cache: "no-store" })
      const data = await r.json()
      if (!r.ok) throw Error(data.error || "Could not open this review.")
      setReview(data)
    } catch (e) { setError(e instanceof Error ? e.message : "Could not open this review.") }
    finally { setBusy(false) }
  }
  function picture(current: Review, revision: string) {
    return "/api/admin/unibix/shared-booking-evidence?"+new URLSearchParams({
      matchId: current.matchId, accommodationId: current.accommodationId, revision,
    })
  }
  async function issue(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!review || !issuanceEnabled || busy) return
    const data = new FormData(e.currentTarget)
    const requesterCase = String(data.get("requesterCase") ?? "").trim().toUpperCase()
    const recipientCase = String(data.get("recipientCase") ?? "").trim().toUpperCase()
    if (requesterCase === recipientCase) { setError("Use two different identity verification references."); return }
    setBusy(true); setError(""); setNotice("")
    try {
      const r = await fetch(approval, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({
        matchId:review.matchId, accommodationId:review.accommodationId, annualRent:review.annualRent,
        requester:{ ...review.requester, verificationCase:requesterCase, staffVerified:data.get("requesterVerified")==="on" },
        recipient:{ ...review.recipient, verificationCase:recipientCase, staffVerified:data.get("recipientVerified")==="on" },
        confirm:data.get("confirm")==="on",
      }) })
      const result = await r.json()
      if (!r.ok) throw Error(result.error || "Nothing was issued.")
      setReview(null); setNotice("Both private payment slots are ready. Each student can open only their own slot.")
      await refresh().catch(() => setError("Booking was issued, but the queue did not refresh."))
    } catch (e) { setError(e instanceof Error ? e.message : "Could not issue the booking.") }
    finally { setBusy(false) }
  }

  return <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
    <header><h1 className="text-2xl font-semibold">Shared room identity review</h1>
      <p className="mt-2 text-sm text-muted-foreground">Verify each student independently before issuing one room reservation. Never share the photos or verification references.</p>
    </header>
    {error && <p role="alert" className="text-red-600">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    <section className="space-y-3" aria-label="Ready for identity review">
      {!rows.length && <p>No pairs ready for review.</p>}
      {rows.map(row => <button key={row.match_id+row.accommodation_id} disabled={busy}
        className="block w-full rounded-lg border p-3 text-left" onClick={() => openReview(row)}>
        <strong>{row.listing_name}</strong><span className="ml-3">{formatter.format(row.rent_amount)} annual rent</span>
      </button>)}
    </section>
    {review && <form onSubmit={issue} className="space-y-5 rounded-xl border p-4">
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
        {(["requester","recipient"] as const).map((role,index) => <div key={role} className="space-y-3">
          <h2 className="font-semibold">Student {index+1}</h2>
          {/* The evidence endpoint checks trusted staff on every request. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="h-56 w-full rounded-lg bg-muted object-contain" alt={"Private identity submission for student "+(index+1)}
               src={picture(review,review[role].evidenceRevision)} referrerPolicy="no-referrer" />
          <label className="block">Verification case <input name={role+"Case"} required pattern="TBX-VERIFY-[A-Z0-9]{8,40}" className="mt-1 w-full rounded border p-2" /></label>
          <label className="flex gap-2"><input type="checkbox" name={role+"Verified"} required /> I independently verified this student and recorded the case.</label>
        </div>)}
      </fieldset>
      <label className="flex gap-2"><input type="checkbox" name="confirm" required /> Reserve one room and issue both private slots at a combined annual rent of {formatter.format(review.annualRent)} before fees.</label>
      <button disabled={!issuanceEnabled || busy} className="rounded bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">
        {issuanceEnabled ? "Issue both payment slots" : "Issuance is paused"}
      </button>
    </form>}
  </main>
}
