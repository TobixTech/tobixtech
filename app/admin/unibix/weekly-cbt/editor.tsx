"use client"
import { useRouter } from "next/navigation"
import { useRef, useState, type FormEvent } from "react"
import { WeeklyChallengeBuilder, builderRequest } from "./builder"
import type { BuilderDraft } from "@/app/api/admin/unibix/weekly-cbt-builder/model"

type Round = { id: string; title: string; state: string; opens_at: string; closes_at: string; duration_seconds: number }
type Question = { prompt: string; options: string[]; correctOption: number }
type Draft = Round & { draft_revision: number; questions: Question[] }
const inputClass = "w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-slate-100"
const button = "min-h-11 rounded-lg border border-cyan-500/50 px-4 font-semibold text-cyan-100 disabled:opacity-50"
const primary = "min-h-11 rounded-lg bg-cyan-300 px-4 font-bold text-slate-950 disabled:opacity-50"
const localTime = (value: string) => new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos",
}).format(new Date(value))
const inputTime = (value: string) => new Date(Date.parse(value) + 3_600_000).toISOString().slice(0,16)
const newQuestion = (): Question => ({ prompt: "", options: ["", "", "", ""], correctOption: 0 })
const newBank = () => Array.from({ length: 15 }, newQuestion)
const completed = (item: Question) => item.prompt.trim().length >= 8 && item.options.length === 4
  && item.options.every(x => x.trim()) && new Set(item.options.map(x => x.trim().normalize("NFKC").toLowerCase())).size === 4
  && item.correctOption >= 1 && item.correctOption <= 4
const letters = ["A", "B", "C", "D"]

export function WeeklyChallengeEditor({ rounds, selected }: { rounds: Round[]; selected: string | null }) {
  const router = useRouter()
  const flight = useRef(false)
  const [editing, setEditing] = useState(false)
  const [builder, setBuilder] = useState<{draft:BuilderDraft|null}|null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [questions, setQuestions] = useState(newBank)
  const [position, setPosition] = useState(0)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState("")
  const [imports, setImports] = useState("")
  const question = questions[position]
  async function send(body: object) {
    if (flight.current) return null
    flight.current = true; setBusy(true); setStatus("")
    try {
      const r = await fetch("/api/admin/unibix/weekly-cbt", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || "Could not save the challenge.")
      return data
    } catch (e) { setStatus(e instanceof Error ? e.message : "Could not load the challenge."); return null }
    finally { flight.current = false; setBusy(false) }
  }
  function startNew() {
    setEditing(true); setDraft(null); setQuestions(newBank()); setPosition(0); setImports(""); setStatus("")
  }
  async function openDraft(id: string) {
    // Probe for the bank-based draft first; null is the explicit legacy response.
    if(flight.current)return
    flight.current=true;setBusy(true);setStatus("")
    try{
      const data=await builderRequest({action:"read",id})
      if(data.draft){setBuilder({draft:data.draft});return}
    }catch(e){setStatus(e instanceof Error?e.message:"Could not open the draft.");return}
    finally{flight.current=false;setBusy(false)}
    const data = await send({ action: "read", id })
    if (!data) return
    const next = data.draft as Draft
    if (!next || !Array.isArray(next.questions)) { setStatus("Couldn’t open that draft."); return }
    const bank = [...next.questions]
    while (bank.length < 15) bank.push(newQuestion())
    setDraft(next); setQuestions(bank); setPosition(0); setImports(""); setEditing(true)
  }
  function updateQuestion(values: Partial<Question>) {
    setQuestions(items => items.map((item, index) => index === position ? { ...item, ...values } : item))
  }
  function importQuestions() {
    let bank: unknown
    try { bank = JSON.parse(imports) } catch { setStatus("Enter a valid JSON array."); return }
    if (!Array.isArray(bank) || bank.length < 15 || bank.length > 30 || !bank.every(item =>
      item && typeof item.prompt === "string" && item.prompt.length <= 800
      && Array.isArray(item.options) && item.options.every((x: unknown) => typeof x === "string" && x.length <= 240)
      && Number.isInteger(item.correctOption) && completed(item))) {
      setStatus("Use 15–30 questions with four different choices and a correct option from 1 to 4.")
      return
    }
    setQuestions(bank.map(({prompt, options, correctOption}) => ({prompt, options, correctOption})))
    setPosition(0); setImports(""); setStatus("Question bank loaded. Review it before saving.")
  }
  async function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const incomplete = questions.findIndex(item => !completed(item))
    if (incomplete >= 0) {
      setPosition(incomplete); setStatus("Finish question " + (incomplete + 1) + " before saving.")
      return
    }
    const values = new FormData(event.currentTarget)
    const opens = new Date(String(values.get("opensAt")) + "+01:00")
    const closes = new Date(String(values.get("closesAt")) + "+01:00")
    if (!Number.isFinite(opens.getTime()) || !Number.isFinite(closes.getTime())) {
      setStatus("Enter valid opening and closing times."); return
    }
    const result = await send({ ...(draft ? { action: "edit", id: draft.id, revision: draft.draft_revision } : { action: "create" }),
      title: values.get("title"), opensAt: opens.toISOString(), closesAt: closes.toISOString(),
      durationMinutes: Number(values.get("minutes")), questions })
    if (result) { setEditing(false); setStatus("Challenge draft saved."); router.refresh() }
  }
  async function schedule(round: Round) {
    if (!window.confirm("Schedule this challenge and lock its questions and bank pools?")) return
    if (await send({ action: "schedule", id: round.id })) {
      setStatus("Challenge scheduled."); router.refresh()
    }
  }
  return <section className="space-y-4">
    {!editing && !builder && <div className="flex flex-wrap gap-2">
      <button type="button" disabled={busy} onClick={()=>{setStatus("");setBuilder({draft:null})}} className={primary}>Build challenge from banks</button>
      <button type="button" disabled={busy} onClick={startNew} className={button}>Create manual draft (legacy)</button>
    </div>}
    {builder&&<WeeklyChallengeBuilder key={builder.draft?.id??"new-builder"} draft={builder.draft}
      onClose={()=>setBuilder(null)} onSaved={()=>{setBuilder(null);setStatus("Challenge builder draft saved privately.");router.refresh()}}/>}
    {editing && <form key={draft?.id??"new"} onSubmit={event => void saveDraft(event)} className="space-y-4 rounded-2xl border border-slate-700 bg-slate-900 p-5">
      <h2 className="text-lg font-semibold">{draft ? "Edit challenge draft" : "Create challenge draft"}</h2>
      <label className="block">Challenge title<input name="title" required minLength={3} maxLength={120} defaultValue={draft?.title} className={inputClass}/></label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label>Opens (WAT)<input name="opensAt" type="datetime-local" required defaultValue={draft&&inputTime(draft.opens_at)||undefined} className={inputClass}/></label>
        <label>Closes (WAT)<input name="closesAt" type="datetime-local" required defaultValue={draft&&inputTime(draft.closes_at)||undefined} className={inputClass}/></label>
        <label>Time limit (minutes)<input name="minutes" type="number" min={1} max={60} required defaultValue={draft?draft.duration_seconds/60:15} className={inputClass}/></label>
      </div>
      <fieldset className="space-y-3 rounded-xl border border-slate-700 p-4">
        <legend className="px-1 font-semibold">Question bank</legend>
        <p className="text-sm text-slate-300">{questions.filter(completed).length} of {questions.length} questions ready. Use 15–30 questions.</p>
        <div aria-label="Choose a question" className="flex flex-wrap gap-2">
          {questions.map((item, index) => <button type="button" key={index} onClick={()=>setPosition(index)}
            aria-label={"Question "+(index+1)+(completed(item)?", ready":", incomplete")} aria-pressed={index===position}
            className={"min-h-10 min-w-10 rounded-lg border text-sm "+(index===position?"border-cyan-300 bg-cyan-200/10":completed(item)?"border-emerald-600":"border-slate-600")}>{index+1}</button>)}
        </div>
        <label htmlFor="weekly-question-prompt" className="block">Question {position+1}</label>
        <textarea id="weekly-question-prompt" value={question.prompt} maxLength={800}
          onChange={e=>updateQuestion({prompt:e.target.value})} rows={3} className={inputClass}/>
        <div className="grid gap-3 sm:grid-cols-2">
          {letters.map((letter,index)=><label key={letter}>Choice {letter}
            <input value={question.options[index]} maxLength={240} className={inputClass}
              onChange={e=>updateQuestion({options:question.options.map((option,i)=>i===index?e.target.value:option)})}/>
          </label>)}
        </div>
        <label className="block">Correct choice
          <select value={question.correctOption} onChange={e=>updateQuestion({correctOption:Number(e.target.value)})} className={inputClass}>
            <option value={0}>Select an answer</option>
            {letters.map((letter,index)=><option key={letter} value={index+1}>{letter}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={position===0} className={button} onClick={()=>setPosition(position-1)}>Previous</button>
          <button type="button" disabled={position===questions.length-1} className={button} onClick={()=>setPosition(position+1)}>Next question</button>
          <button type="button" disabled={questions.length===30} className={button} onClick={()=>{setQuestions(items=>[...items,newQuestion()]);setPosition(questions.length)}}>Add a question</button>
          {questions.length>15&&<button type="button" className={button} onClick={()=>{setQuestions(items=>items.filter((_,i)=>i!==position));setPosition(Math.min(position,questions.length-2))}}>Remove question</button>}
        </div>
      </fieldset>
      <details className="space-y-2 text-sm"><summary className="cursor-pointer">Import a question bank</summary>
        <textarea aria-label="Question bank JSON" value={imports} maxLength={60_000} onChange={e=>setImports(e.target.value)} rows={4}
          placeholder={'[{"prompt":"Question text","options":["A","B","C","D"],"correctOption":1}]'} className={inputClass}/>
        <button type="button" disabled={busy||!imports} onClick={importQuestions} className={button}>Load questions</button>
      </details>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className={primary}>Save draft</button>
        <button type="button" disabled={busy} onClick={()=>setEditing(false)} className={button}>Close editor</button>
      </div>
    </form>}
    {status && <p role="status" className="text-sm text-cyan-100">{status}</p>}
    <ul className="divide-y divide-slate-700 rounded-2xl border border-slate-700 bg-slate-900">
      {rounds.length===0 && <li className="p-4 text-slate-300">No challenges yet.</li>}
      {rounds.map(round => <li key={round.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h3 className="font-semibold">{round.title}</h3>
          <p className="text-sm text-slate-300">{round.id===selected ? "Selected" : round.state} · {localTime(round.opens_at)} to {localTime(round.closes_at)} WAT · {round.duration_seconds / 60} min</p>
        </div>
        {round.state==="draft" && <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy||editing||Boolean(builder)} onClick={()=>void openDraft(round.id)} className={button}>Edit draft</button>
          <button type="button" disabled={busy||editing||Boolean(builder)} onClick={()=>void schedule(round)} className={button}>Schedule challenge</button>
        </div>}
      </li>)}
    </ul>
  </section>
}
