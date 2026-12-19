"use client"

import Link from "next/link"
import { useEffect, useRef, useState, type FormEvent } from "react"
import {
  anonymousTalkPrivacy, anonymousTalkReasons, anonymousTalkRules, type AnonymousModerationEntry,
  type AnonymousTalkEntry, type AnonymousTalkPost, type AnonymousTalkReason,
} from "@/lib/unibix/anonymous-talk-model"

const btn = "rounded-xl border border-border px-4 py-2 font-semibold hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50"
const main = "rounded-xl bg-cyan-700 px-4 py-2 font-semibold text-white hover:bg-cyan-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50"
const panel = "space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-6"
type Feed = { posts: AnonymousTalkPost[]; thread?: AnonymousTalkPost; nextOffset: number | null }
type Mine = { posts: AnonymousTalkEntry[] }
type Queue = { pending: AnonymousModerationEntry[]; reported: AnonymousModerationEntry[] }

async function api<T>(action: string, params = {}, signal?: AbortSignal): Promise<T> {
  const res = await fetch("/api/unibix/anonymous-talk", {
    method: "POST", credentials: "same-origin", cache: "no-store", signal,
    headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...params, action }),
  })
  const v = await res.json()
  if (!res.ok) throw new Error(typeof v.error === "string" ? v.error : "Couldn’t complete this request.")
  return v as T
}
const message = (e: unknown) => e instanceof Error ? e.message : "Something went wrong."
const timestamp = (s: string) => new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos",
}).format(new Date(s))

function PostBody({ value }: { value: AnonymousTalkPost }) {
  return <>
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <p className="font-semibold">Anonymous student</p>
      <time dateTime={value.createdAt} className="text-xs text-muted-foreground">{timestamp(value.createdAt)}</time>
    </div>
    <p className="whitespace-pre-wrap break-words">{value.body}</p>
  </>
}

export function AnonymousTalkWeb() {
  const [section, setSection] = useState<"feed" | "mine">("feed")
  const [parentId, setParentId] = useState<string | null>(null)
  const [feed, setFeed] = useState<Feed | null>(null)
  const [mine, setMine] = useState<AnonymousTalkEntry[] | null>(null)
  const [compose, setCompose] = useState(false)
  const [body, setBody] = useState("")
  const [reporting, setReporting] = useState<string | null>(null)
  const [reportReason, setReportReason] = useState<AnonymousTalkReason>("harassment")
  const [messageText, setMessage] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const flight = useRef(false)
  const submission = useRef<{ id: string; body: string; parentId: string | null } | null>(null)

  useEffect(() => {
    const ctrl = new AbortController()
    setError(""); setFeed(null); setMine(null)
    const request = section === "mine"
      ? api<Mine>("mine", {}, ctrl.signal).then(data => { if (!ctrl.signal.aborted) setMine(data.posts) })
      : api<Feed>("list", { parentId }, ctrl.signal).then(data => { if (!ctrl.signal.aborted) setFeed(data) })
    void request.catch(e => { if (!ctrl.signal.aborted) setError(message(e)) })
    return () => ctrl.abort()
  }, [section, parentId, refresh])

  function navigate(target: "feed" | "mine", thread: string | null = null) {
    setSection(target); setParentId(thread); setCompose(false); setReporting(null); setMessage("")
    if (thread !== parentId) { setBody(""); submission.current = null }
  }
  async function run(work: () => Promise<void>) {
    if (flight.current) return
    flight.current = true; setBusy(true); setError(""); setMessage("")
    try { await work() } catch (e) { setError(message(e)) }
    finally { flight.current = false; setBusy(false) }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    void run(async () => {
      const text = body.trim()
      const previous = submission.current
      const current = previous?.body === text && previous.parentId === parentId
        ? previous : { id: globalThis.crypto.randomUUID(), body: text, parentId }
      submission.current = current
      const result = await api<{ state: AnonymousTalkEntry["state"] | "withdrawn" }>("submit", { body: text, parentId, requestId: current.id })
      if (!result?.state) throw new Error("Submission was not confirmed.")
      submission.current = null
      navigate("mine")
      setBody(""); setRefresh(value=>value+1)
      setMessage(result.state==="pending"?"Sent for staff review.":"Submission found. Its current status is shown below.")
    })
  }

  function card(value: AnonymousTalkPost, canOpen = false) {
    return <article key={value.id} className={panel}>
      <PostBody value={value}/>
      <div className="flex flex-wrap gap-2">
        {canOpen && <button className={btn} disabled={busy} onClick={() => navigate("feed", value.id)}>Read or reply</button>}
        <button className={btn} disabled={busy} onClick={() => { setReporting(value.id); setReportReason("harassment") }}>Report</button>
      </div>
      {reporting === value.id && <form className="flex flex-wrap items-center gap-2" onSubmit={e => {
        e.preventDefault()
        void run(async () => { await api("report", { postId: value.id, reason: reportReason }); setReporting(null); setMessage("Report sent for staff review.") })
      }}>
        <label htmlFor={`reason-${value.id}`}>Reason</label>
        <select id={`reason-${value.id}`} className={btn} value={reportReason}
          onChange={e => setReportReason(e.target.value as AnonymousTalkReason)} disabled={busy}>
          {Object.entries(anonymousTalkReasons).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
        </select>
        <button type="submit" className={main} disabled={busy}>Send report</button>
        <button type="button" className={btn} disabled={busy} onClick={() => setReporting(null)}>Cancel</button>
      </form>}
    </article>
  }

  return <div className="space-y-6">
    <div className={panel}>
      <p>{anonymousTalkPrivacy}</p>
      <p className="text-sm text-muted-foreground">{anonymousTalkRules}</p>
      <div className="flex flex-wrap gap-2">
        <button className={btn} aria-pressed={section === "feed"} disabled={busy} onClick={() => navigate("feed")}>Discussions</button>
        <button className={btn} aria-pressed={section === "mine"} disabled={busy} onClick={() => navigate("mine")}>My submissions</button>
        <Link href="/talk" className={btn}>Regular Tobix Talk</Link>
      </div>
    </div>
    {error && <p role="alert" className={panel}>{error} {error.startsWith("Sign in") && <Link href="/talk" className="underline">Go to Tobix Talk to sign in</Link>}{" "}
      <button className={btn} disabled={busy} onClick={() => setRefresh(n => n + 1)}>Refresh</button></p>}
    {messageText && <div className={panel}><p role="status">{messageText}</p></div>}
    {section === "mine" && (mine ? mine.length ? <div className="space-y-4">
      {mine.map(value => <article key={value.id} className={panel}>
        <p className="font-semibold">{value.withdrawn?"Withdrawn by you":{pending:"Awaiting staff review",approved:"Published",rejected:"Not approved",removed:"Removed"}[value.state]}</p><PostBody value={value}/>
        {value.state==="pending"&&<button className={btn} disabled={busy} onClick={()=>{
          if (!window.confirm("Withdraw this submission from staff review?")) return
          void run(async()=>{
            await api("withdraw",{postId:value.id})
            setMine(current=>current?.map(item=>item.id===value.id?{...item,state:"removed",withdrawn:true}:item)??null)
            setMessage("Submission withdrawn.")
          })
        }}>Withdraw submission</button>}
      </article>)}
    </div> : <p>No submissions yet.</p> : !error && <p role="status">Loading your submissions…</p>)}
    {section === "feed" && (feed ? <div className="space-y-5">
      {feed.thread && <><button className={btn} disabled={busy} onClick={() => navigate("feed")}>Back to discussions</button>{card(feed.thread)}</>}
      {!compose&&<button className={main} type="button" disabled={busy} onClick={()=>setCompose(true)}>{feed.thread?"Write a reply":"Start a discussion"}</button>}
      {compose&&<form onSubmit={submit} className={panel}>
        <label className="block font-semibold" htmlFor="anonymous-body">{feed.thread ? "Write an anonymous reply" : "Start an anonymous discussion"}</label>
        <textarea id="anonymous-body" autoFocus className="min-h-28 w-full rounded-xl border border-border bg-background p-3"
          value={body} onChange={e => setBody(e.target.value)} minLength={8} maxLength={800} required disabled={busy}/>
        <p className="text-xs text-muted-foreground">{body.length}/800 characters</p>
        <button className={main} type="submit" disabled={busy || body.trim().length < 8}>Send for review</button>
        <button className={btn+" ml-2"} type="button" disabled={busy} onClick={()=>setCompose(false)}>Cancel writing</button>
      </form>}
      {feed.posts.length ? feed.posts.map(x => card(x, !feed.thread)) : <p>{feed.thread ? "No approved replies yet." : "No approved discussions yet."}</p>}
      {feed.nextOffset !== null && <button className={btn} disabled={busy} onClick={() => void run(async () => {
        const next = await api<Feed>("list", { parentId, offset: feed.nextOffset })
        setFeed({ ...next, posts: [...new Map([...feed.posts, ...next.posts].map(value => [value.id, value])).values()] })
      })}>Load more</button>}
    </div> : !error && <p role="status">Loading discussions…</p>)}
  </div>
}

export function AnonymousTalkModeration() {
  const [queue, setQueue] = useState<Queue | null>(null)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [busy, setBusy] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [confirm, setConfirm] = useState<{ item: AnonymousModerationEntry; decision: string } | null>(null)
  useEffect(() => {
    const ctrl = new AbortController()
    setError("")
    void api<Queue>("moderation", {}, ctrl.signal).then(q => {
      if (!ctrl.signal.aborted) setQueue(q)
    }, e => { if (!ctrl.signal.aborted) setError(message(e)) })
    return () => ctrl.abort()
  }, [refresh])

  async function apply() {
    if (!confirm || busy) return
    setBusy(true); setNotice(""); setError("")
    try {
      await api("review", { postId: confirm.item.id, decision: confirm.decision })
      setNotice("Moderation decision saved."); setConfirm(null); setRefresh(n => n + 1)
    } catch (e) { setError(message(e)) } finally { setBusy(false) }
  }

  function row(item: AnonymousModerationEntry, isReport: boolean) {
    return <article key={item.id} className={panel}>
      <p className="text-sm text-muted-foreground">{item.parentId ? "Reply" : "Discussion"}</p>
      <PostBody value={item}/>
      {!!item.reasons.length && <p className="text-sm">Reports: {item.reasons.map(r => anonymousTalkReasons[r]).join(", ")}</p>}
      <div className="flex flex-wrap gap-2">
        {(isReport ? ["keep", "remove"] : ["approve", "reject"]).map(decision => <button
          key={decision} className={btn + " capitalize"} disabled={busy} onClick={() => setConfirm({ item, decision })}>{decision}</button>)}
      </div>
      {confirm?.item.id === item.id && <div className="space-y-2 rounded-xl border p-3">
        <p>Confirm: {confirm.decision} this {item.parentId ? "reply" : "discussion"}?</p>
        <button className={main} disabled={busy} onClick={() => void apply()}>Confirm</button>{" "}
        <button className={btn} disabled={busy} onClick={() => setConfirm(null)}>Cancel</button>
      </div>}
    </article>
  }

  return <div className="space-y-6">
    <p>{anonymousTalkRules} Decisions are recorded in a private audit trail.</p>
    <button className={btn} disabled={busy} onClick={() => setRefresh(n => n + 1)}>Refresh queue</button>
    {!!error && <p role="alert">{error}</p>}{!!notice && <p role="status">{notice}</p>}
    {!queue && !error && <p role="status">Loading moderation queue…</p>}
    {queue && <>
      <section className="space-y-3"><h2 className="text-xl font-bold">Awaiting approval</h2>
        {queue.pending.length ? queue.pending.map(item => row(item, false)) : <p>No pending submissions.</p>}
      </section>
      <section className="space-y-3"><h2 className="text-xl font-bold">Reported posts</h2>
        {queue.reported.length ? queue.reported.map(item => row(item, true)) : <p>No open reports.</p>}
      </section>
    </>}
  </div>
}
