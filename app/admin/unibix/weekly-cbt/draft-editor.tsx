"use client"

import { useEffect, useState, type FormEvent } from "react"

type Exam = { id:string; title:string; course_code:string|null; department:string|null; level:string|null; total_questions:number }
type Draft = { id:string; slug:string; title:string; opens_at:string; closes_at:string; duration_seconds:number; unibix_cbt_round_questions?: {count:number}[] }
const endpoint = "/api/admin/unibix/weekly-cbt-drafts"
const field = "w-full rounded-lg border bg-background px-3 py-2"
const lagos = new Intl.DateTimeFormat("en-NG",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Lagos"})

export function WeeklyDraftEditor() {
  const [exams,setExams]=useState<Exam[]>([])
  const [drafts,setDrafts]=useState<Draft[]>([])
  const [selected,setSelected]=useState<Exam[]>([])
  const [search,setSearch]=useState("")
  const [total,setTotal]=useState(30)
  const [loading,setLoading]=useState(true)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState("")
  const [error,setError]=useState("")
  async function load() {
    setLoading(true)
    try {
      const r=await fetch(endpoint,{cache:"no-store"})
      const out=await r.json()
      if(!r.ok) throw Error(out.error)
      setExams(out.exams); setDrafts(out.drafts)
    } catch(e) { setError(e instanceof Error ? e.message : "Could not load the exam bank.") }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() },[])
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || loading || !selected.length) return
    const form=event.currentTarget
    const f=new FormData(form)
    setBusy(true);setMessage("");setError("")
    try {
      const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        title:f.get("title"),slug:f.get("slug"),duration:Number(f.get("duration")),total,
        opensAt:f.get("opensAt")+":00+01:00",closesAt:f.get("closesAt")+":00+01:00",examIds:selected.map(e=>e.id),
      })})
      const out=await r.json()
      if(!r.ok) throw Error(out.error)
      setMessage("Saved privately: "+out.questionCount+" mixed questions. The challenge was not launched.")
      form.reset();setTotal(30);setSelected([])
      await load()
    } catch(e) { setError(e instanceof Error ? e.message : "Could not confirm the save.") }
    finally { setBusy(false) }
  }
  const filtered=exams.filter(e=>[e.course_code,e.title,e.department,e.level].join(" ").toLowerCase().includes(search.trim().toLowerCase()))
  return <section className="space-y-4 rounded-2xl border p-4 sm:p-6">
    <header><h1 className="text-2xl font-bold">Weekly CBT drafts</h1>
      <p className="text-sm text-muted-foreground">Build a challenge from existing FUOYE exams. Saving here never opens the challenge to students.</p></header>
    {drafts.length>0 && <ul aria-label="Saved challenge drafts" className="space-y-2">{drafts.map(d=><li key={d.id} className="rounded-lg border p-3">
      <strong>{d.title}</strong> <span className="text-sm">· Private draft</span>
      <p className="text-sm text-muted-foreground">{d.unibix_cbt_round_questions?.[0]?.count ?? "—"} questions · {d.duration_seconds/60} minutes · Proposed: {lagos.format(new Date(d.opens_at))} to {lagos.format(new Date(d.closes_at))} WAT</p>
    </li>)}</ul>}
    <form onSubmit={save} className="space-y-4">
      <fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2">
        <label>Title<input className={field} name="title" required minLength={4} maxLength={120}/></label>
        <label>Draft slug<input className={field} name="slug" required pattern="[a-z0-9][a-z0-9\x2d]{2,79}" placeholder="fuoye-weekly-cbt-week-2"/></label>
        <label>Proposed start (WAT)<input className={field} name="opensAt" type="datetime-local" required/></label>
        <label>Proposed end (WAT)<input className={field} name="closesAt" type="datetime-local" required/></label>
        <label>Total questions<input className={field} type="number" min={15} max={30} value={total} onChange={e=>setTotal(e.currentTarget.valueAsNumber || 0)} required/></label>
        <label>Minutes<input className={field} name="duration" type="number" min={1} max={60} defaultValue={15} required/></label>
      </fieldset>
      <label className="block">Find exams by course code, name or department
        <input type="search" className={field} value={search} onChange={e=>setSearch(e.currentTarget.value)} disabled={busy} />
      </label>
      <div className="max-h-60 space-y-2 overflow-auto rounded-lg border p-3">
        {loading ? <p>Loading exam bank…</p> : filtered.length===0 ? <p>No eligible exams match your search.</p> : filtered.map(e=>{
          const checked=selected.some(s=>s.id===e.id)
          return <label key={e.id} className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={checked} disabled={busy||(!checked&&selected.length>=10)}
              onChange={()=>setSelected(list=>checked?list.filter(s=>s.id!==e.id):[...list,e])}/>
            <span><strong>{e.course_code}</strong> {e.title} <span className="text-muted-foreground">({[e.department,e.level].filter(Boolean).join(", ") || "FUOYE"})</span></span>
          </label>
        })}
      </div>
      <div className="text-sm"><strong>{selected.length} selected</strong>
        {selected.length>0 && <ul className="list-disc pl-5">{selected.map((e,i)=><li key={e.id}>
          {e.course_code} · {e.title}: {Math.floor(total/selected.length)+(i<total%selected.length?1:0)} questions{" "}
          <button type="button" disabled={busy} className="underline" onClick={()=>setSelected(s=>s.filter(x=>x.id!==e.id))}>Remove</button>
        </li>)}</ul>}
        <p>The server randomly picks each exam’s share, skips duplicate questions and shuffles the final paper.</p>
      </div>
      {error && <p role="alert">{error} <button type="button" className="underline" onClick={()=>{setError("");void load()}}>Refresh</button></p>}
      {message && <p role="status">{message}</p>}
      <button disabled={loading||busy||!selected.length} className="rounded-lg bg-cyan-300 px-4 py-2 font-semibold text-slate-950 disabled:opacity-50">
        {busy ? "Saving…" : "Save private draft"}
      </button>
    </form>
  </section>
}
