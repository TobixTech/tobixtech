"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import { wordCategories, wordCategoryNames } from "@/lib/unibix/daily-word"

type Category = (typeof wordCategories)[number]
type Form = { category: Category; title: string; body: string; source: string; arabic: string; publish_on: string; published: boolean }
type Entry = Omit<Form, "source" | "arabic" | "publish_on"> & {
  id: string; source: string | null; arabic: string | null; publish_on: string | null; revision: number
}
const empty: Form = { category: "reflection", title: "", body: "", source: "", arabic: "", publish_on: "", published: false }
const route = "/api/admin/unibix/word-of-the-day"
const input = "mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2.5 text-slate-100"
const button = "min-h-11 rounded-xl border border-slate-600 px-4 font-semibold disabled:opacity-50"

export function DailyWordEditor() {
  const [items, setItems] = useState<Entry[]>([])
  const [nextOffset, setNextOffset] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [reload, setReload] = useState(0)
  const [status, setStatus] = useState("")
  const [error, setError] = useState("")
  const [editing, setEditing] = useState<Entry | null>(null)
  const [form, setForm] = useState<Form>(empty)
  const flight = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    void readPage(0, controller.signal).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [reload])

  async function readPage(offset: number, signal?: AbortSignal) {
    try {
      const res = await fetch(route + "?offset=" + offset, { signal, cache: "no-store" })
      const result = await res.json()
      if (!res.ok || !Array.isArray(result.items)) throw new Error(result.error || "Could not load entries.")
      if (signal?.aborted) return
      setItems(previous => offset ? [...new Map([...previous, ...result.items].map(item => [item.id, item])).values()] : result.items)
      setNextOffset(result.nextOffset)
      setError("")
    } catch (cause) {
      if (!signal?.aborted) setError(cause instanceof Error ? cause.message : "Could not load entries.")
    }
  }

  function select(item: Entry | null) {
    setEditing(item)
    setForm(item ? { category: item.category, title: item.title, body: item.body, source: item.source ?? "",
      arabic: item.arabic ?? "", publish_on: item.publish_on ?? "", published: item.published } : empty)
    setError("")
    setStatus("")
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (flight.current) return
    flight.current = true
    setBusy(true)
    setStatus("")
    setError("")
    try {
      const res = await fetch(route, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        ...form, source: form.source.trim() || null, arabic: form.category === "quran" ? form.arabic.trim() : null,
        publish_on: form.publish_on || null, ...(editing ? { id: editing.id, revision: editing.revision } : {}),
      }) })
      const result = await res.json()
      if (!res.ok || !result.item) throw new Error(result.error || "Could not save the entry.")
      select(null)
      setStatus(form.published ? (form.publish_on ? "Published for " + form.publish_on + "." : "Published in the daily rotation.") : "Draft saved.")
      setReload(value => value + 1)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the entry.")
    } finally {
      flight.current = false
      setBusy(false)
    }
  }

  const change = <K extends keyof Form>(key: K, value: Form[K]) => setForm(current => ({ ...current, [key]: value }))
  return <div className="space-y-5">
    <form onSubmit={event => void save(event)} className="space-y-4 rounded-2xl border border-slate-700 bg-slate-900 p-5">
      <fieldset disabled={busy} className="space-y-4">
        <legend className="text-lg font-semibold">{editing ? "Edit entry" : "Add an entry"}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Category<select className={input} value={form.category} onChange={event => change("category", event.target.value as Category)}>
            {wordCategories.map(item => <option key={item} value={item}>{wordCategoryNames[item]}</option>)}
          </select></label>
          <label>Title<input className={input} required maxLength={90} value={form.title} onChange={event => change("title", event.target.value)}/></label>
        </div>
        {form.category === "quran" && <label className="block">Arabic verse
          <textarea dir="rtl" lang="ar" className={input} rows={3} required maxLength={800} value={form.arabic} onChange={event => change("arabic", event.target.value)}/>
        </label>}
        <label className="block">{form.category === "quran" ? "English translation" : "Text"}
          <textarea className={input} rows={4} required maxLength={1000} value={form.body} onChange={event => change("body", event.target.value)}/>
        </label>
        <label className="block">{form.category === "reflection" ? "Source (optional)" : "Verse reference and translation"}
          <input className={input} required={form.category !== "reflection"} maxLength={160} value={form.source} onChange={event => change("source", event.target.value)}/>
        </label>
        <label className="block">Schedule for a date (WAT)
          <input type="date" className={input} value={form.publish_on} onChange={event => change("publish_on", event.target.value)}/>
        </label>
        <p className="text-sm text-slate-300">Leave the date blank to include the entry in the daily rotation.</p>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={form.published} onChange={event => change("published", event.target.checked)}/> Published</label>
        <div className="flex flex-wrap gap-2">
          <button className="min-h-11 rounded-xl bg-cyan-300 px-4 font-bold text-slate-950 disabled:opacity-55" type="submit">{busy ? "Saving…" : form.published ? "Save and publish" : "Save draft"}</button>
          {editing && <button type="button" className={button} onClick={() => select(null)}>Cancel edit</button>}
        </div>
      </fieldset>
    </form>
    {status && <p role="status" className="text-cyan-100">{status}</p>}
    {error && <div role="alert" className="flex flex-wrap items-center gap-3"><span>{error}</span>
      <button type="button" disabled={busy || loading} className={button} onClick={() => setReload(value => value + 1)}>Refresh entries</button>
    </div>}
    <section className="space-y-2" aria-label="Saved entries">
      <h2 className="text-lg font-semibold">Saved entries</h2>
      {loading && <p role="status">Loading entries…</p>}
      {!loading && !items.length && !error && <p>No entries yet.</p>}
      <ul className="divide-y divide-slate-700 rounded-2xl border border-slate-700">
        {items.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <h3 className="break-words font-semibold">{item.title}</h3>
            <p className="text-sm text-slate-300">{wordCategoryNames[item.category]} · {item.published ? item.publish_on ?? "In rotation" : "Draft"}</p>
          </div>
          <button type="button" className={button} disabled={busy} onClick={() => select(item)} aria-label={"Edit " + item.title}>Edit</button>
        </li>)}
      </ul>
      {nextOffset !== null && <button type="button" className={button} disabled={busy || loading} onClick={() => {
        setLoading(true)
        void readPage(nextOffset).finally(() => setLoading(false))
      }}>Load more</button>}
    </section>
  </div>
}
