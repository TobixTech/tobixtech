"use client"

import { useEffect, useState } from "react"

type State = "pending" | "approved"
type Decision = "approve" | "reject" | "hide"
type Review = {
  id: string; rating: number; body: string; state: State; listing: string
  submittedAt: string; canApprove: boolean
}
type Page = { items: Review[]; nextOffset: number | null }
const labels: Record<Decision,string> = { approve: "Publish review", reject: "Reject review", hide: "Hide review" }
const button = "rounded-lg border border-slate-600 px-3 py-2 text-sm font-semibold text-slate-100 disabled:opacity-50"

async function request(input: object, signal?: AbortSignal) {
  const response = await fetch("/api/admin/unibix/room-reviews", {
    method: "POST", credentials: "same-origin", cache: "no-store", redirect: "error",
    headers: {"Content-Type":"application/json"}, body: JSON.stringify(input), signal,
  })
  const value = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(typeof value?.error === "string" ? value.error : "Reviews unavailable.")
  return value
}

export function RoomReviewsModeration() {
  const [tab, setTab] = useState<State>("pending")
  const [open, setOpen] = useState(false)
  const [offset, setOffset] = useState(0)
  const [version, setVersion] = useState(0)
  const [page, setPage] = useState<Page>({ items: [], nextOffset: null })
  const [selection, setSelection] = useState<{ id: string; decision: Decision } | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")

  useEffect(() => {
    if (!open) return
    const c = new AbortController()
    setLoading(true); setError("")
    void request({ action: "list", state: tab, offset }, c.signal).then((next: Page) => {
      if (!c.signal.aborted && Array.isArray(next.items)) setPage(next)
    }, (e: unknown) => {
      if (!c.signal.aborted) { setError(e instanceof Error ? e.message : "Reviews unavailable."); setPage({ items: [], nextOffset: null }) }
    }).finally(() => { if (!c.signal.aborted) setLoading(false) })
    return () => c.abort()
  }, [tab, offset, version, open])

  async function decide() {
    if (!selection || saving) return
    setSaving(true); setError(""); setNotice("")
    try {
      const {state} = await request({action:"moderate", id:selection.id, decision:selection.decision, confirm:true})
      setNotice(state === "approved" ? "Review published." : state === "hidden" ? "Review hidden." : "Review rejected.")
      setSelection(null)
      setVersion(v => v + 1)
    } catch (error) { setError(error instanceof Error ? error.message : "Could not moderate this review.") }
    finally { setSaving(false) }
  }

  return <section className="space-y-4 rounded-2xl border border-slate-700 bg-slate-900 p-4" aria-labelledby="room-review-heading">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 id="room-review-heading" className="text-lg font-bold">Room reviews</h2>
        <p className="mt-1 text-sm text-slate-300">Reviews must come from verified paid bookings. Reject personal details, abuse or spam before publishing.</p>
      </div>
      <button type="button" className={button} aria-expanded={open} disabled={saving} onClick={() => {
        setOpen(!open); setPage({items: [], nextOffset: null}); setOffset(0); setSelection(null); setNotice("")
      }}>{open ? "Close reviews" : "Open moderation"}</button>
    </div>
    {open && <>
      <div className="flex flex-wrap gap-2" aria-label="Review states">
        {(["pending", "approved"] as const).map(state => <button key={state} type="button" className={button}
          disabled={saving || loading} aria-pressed={tab === state} onClick={() => { if (tab === state && offset === 0) return; setTab(state); setOffset(0); setPage({items: [], nextOffset: null}); setSelection(null); setNotice("") }}>
          {state === "pending" ? "Needs review" : "Published"}
        </button>)}
        <button type="button" className={button} disabled={saving || loading} onClick={() => setVersion(v => v + 1)}>Refresh</button>
      </div>
      {!!error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      {!!notice && <p role="status" className="text-sm text-cyan-300">{notice}</p>}
      {loading ? <p role="status" className="text-sm text-slate-300">Loading reviews…</p> : !page.items.length && !error
        ? <p className="text-sm text-slate-300">No {tab === "pending" ? "reviews awaiting moderation" : "published reviews"} on this page.</p> : null}
      {!loading && page.items.filter(item => item.state === tab).map(item => <article key={item.id} className="space-y-3 rounded-xl border border-slate-700 p-4">
        <h3 className="font-semibold">{item.listing} <span className="text-sm text-cyan-300">· {item.rating}/5</span></h3>
        <p className="whitespace-pre-wrap break-words text-sm text-slate-100">{item.body}</p>
        {selection?.id === item.id ? <div className="space-y-2">
          <p className="text-sm text-slate-300">{selection.decision === "approve" ? "Confirm this text is suitable for students and contains no identifying information." : "Confirm you want to keep this text out of the public listing."}</p>
          <div className="flex flex-wrap gap-2"><button type="button" className={button} disabled={saving}
            onClick={() => void decide()}>{saving ? "Saving…" : labels[selection.decision]}</button>
          <button type="button" className={button} disabled={saving} onClick={() => setSelection(null)}>Cancel</button></div>
        </div> : <div className="flex flex-wrap gap-2">
          {tab === "pending" ? <>
            <button type="button" className={button} disabled={saving || !item.canApprove}
              onClick={() => setSelection({ id: item.id, decision: "approve" })}>Review for publication</button>
            <button type="button" className={button} disabled={saving} onClick={() => setSelection({ id: item.id, decision: "reject" })}>Reject</button>
          </> : <button type="button" className={button} disabled={saving}
            onClick={() => setSelection({ id: item.id, decision: "hide" })}>Hide</button>}
        </div>}
      </article>)}
      {!loading && (offset > 0 || page.nextOffset !== null) && <div className="flex gap-2">
        <button type="button" className={button} disabled={saving || offset === 0} onClick={() => { setOffset(Math.max(0,offset - 30)); setSelection(null) }}>Previous</button>
        <button type="button" className={button} disabled={saving || page.nextOffset === null}
          onClick={() => { if (page.nextOffset !== null) { setOffset(page.nextOffset); setSelection(null) } }}>Next</button>
      </div>}
    </>}
  </section>
}
