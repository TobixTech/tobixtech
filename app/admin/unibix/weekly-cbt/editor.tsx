"use client"
import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"

type Round = { id: string; title: string; state: string; opens_at: string; closes_at: string; duration_seconds: number }
const inputClass = "w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-slate-100"
const button = "min-h-11 rounded-lg border border-cyan-500/50 px-4 font-semibold text-cyan-100 disabled:opacity-50"
const localTime = (value: string) => new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos",
}).format(new Date(value))

export function WeeklyChallengeEditor({ rounds, selected }: { rounds: Round[]; selected: string | null }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState("")
  async function save(body: object, done: string) {
    setBusy(true)
    setStatus("")
    try {
      const r = await fetch("/api/admin/unibix/weekly-cbt", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || "Could not save the challenge.")
      setStatus(done)
      router.refresh()
      return true
    } catch (e) { setStatus(e instanceof Error ? e.message : "Could not save the challenge."); return false }
    finally { setBusy(false) }
  }
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    let questions: unknown
    try { questions = JSON.parse(String(values.get("questions"))) }
    catch { setStatus("Enter the questions as a valid JSON array."); return }
    const ok = await save({ action: "create", title: values.get("title"),
      opensAt: new Date(String(values.get("opensAt")) + "+01:00").toISOString(),
      closesAt: new Date(String(values.get("closesAt")) + "+01:00").toISOString(),
      durationMinutes: Number(values.get("minutes")), questions }, "Challenge draft saved.")
    if (ok) form.reset()
  }
  return <section className="space-y-4">
    <form onSubmit={event => void create(event)} className="space-y-3 rounded-2xl border border-slate-700 bg-slate-900 p-5">
      <h2 className="text-lg font-semibold">Create a challenge draft</h2>
      <label className="block">Challenge title<input name="title" required minLength={3} maxLength={120} className={inputClass}/></label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label>Opens (WAT)<input name="opensAt" type="datetime-local" required className={inputClass}/></label>
        <label>Closes (WAT)<input name="closesAt" type="datetime-local" required className={inputClass}/></label>
        <label>Time limit (minutes)<input name="minutes" type="number" min={1} max={60} required defaultValue={15} className={inputClass}/></label>
      </div>
      <label className="block">Question bank (JSON)
        <textarea name="questions" rows={7} maxLength={60_000} required className={inputClass}
          placeholder={'[{"prompt":"Question text","options":["A","B","C","D"],"correctOption":1}]'}/>
      </label>
      <p className="text-sm text-slate-300">Add 15–30 questions. Number the correct choice from 1 to 4.</p>
      <button type="submit" disabled={busy} className={button}>Save draft</button>
    </form>
    {status && <p role="status">{status}</p>}
    <ul className="divide-y divide-slate-700 rounded-2xl border border-slate-700 bg-slate-900">
      {rounds.length===0 && <li className="p-4 text-slate-300">No challenges yet.</li>}
      {rounds.map(round => <li key={round.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h3 className="font-semibold">{round.title}</h3>
          <p className="text-sm text-slate-300">{round.id===selected ? "Selected" : round.state} · {localTime(round.opens_at)} to {localTime(round.closes_at)} WAT · {round.duration_seconds / 60} min</p>
        </div>
        {round.state==="draft" && <button type="button" disabled={busy} className={button}
          onClick={() => { if (window.confirm("Schedule this challenge and lock its questions?")) void save({ action: "schedule", id: round.id }, "Challenge scheduled.") }}>Schedule challenge</button>}
      </li>)}
    </ul>
  </section>
}
