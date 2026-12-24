"use client"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { WeeklyChallengeBuilder, builderRequest } from "./builder"
import { ChallengeReports } from "./reports"
import type { BuilderDraft } from "@/app/api/admin/unibix/weekly-cbt-builder/model"

type Round = { id: string; title: string; state: string; opens_at: string; closes_at: string; duration_seconds: number; draft_revision:number; archived_at:string|null; ended_at?:string|null; paused_at?:string|null; effective_closes_at?:string|null }
type Question = { prompt: string; options: string[]; correctOption: number }
type Draft = Round & { questions: Question[] }
type LifecycleAction = "schedule"|"unschedule"|"archive"|"restore"|"end"|"pause"|"resume"|"reopen"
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

export function WeeklyChallengeEditor({ rounds, selected, serverNow }: { rounds: Round[]; selected: string | null; serverNow: string }) {
  const router = useRouter()
  const flight = useRef(false)
  const [rows,setRows]=useState(rounds)
  const [selectedId,setSelectedId]=useState(selected)
  const [now,setNow]=useState(Date.parse(serverNow))
  useEffect(()=>{setRows(rounds);setSelectedId(selected)},[rounds,selected])
  useEffect(()=>{
    const start=performance.now(),base=Date.parse(serverNow)
    setNow(base)
    const timer=window.setInterval(()=>setNow(base+performance.now()-start),5_000)
    return()=>window.clearInterval(timer)
  },[serverNow])
  const [editing, setEditing] = useState(false)
  const [builder, setBuilder] = useState<{draft:BuilderDraft|null}|null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [questions, setQuestions] = useState(newBank)
  const [position, setPosition] = useState(0)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState("")
  const [imports, setImports] = useState("")
  const [reportId,setReportId]=useState<string|null>(null)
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
  async function lifecycle(round:Round,action:LifecycleAction) {
    let minutes=10
    if(action==="reopen"){const value=window.prompt("Reopen this same elapsed challenge for how many minutes?",String(Math.max(10,Math.ceil(round.duration_seconds/60))));if(value===null)return;minutes=Number(value);if(!Number.isInteger(minutes)||minutes<round.duration_seconds/60||minutes>60){setStatus("Choose a whole-minute window long enough for the full challenge duration (maximum 60 minutes).");return}}
    const confirmation:Record<LifecycleAction,string>={
      schedule:"Schedule this challenge and lock its questions and bank pools?",
      unschedule:"Cancel the schedule for this unopened challenge? It will become a private editable draft. No attempts or results will be deleted.",
      archive:"Delete this private draft from the active list by archiving it? You can restore it later. Its questions and settings will be retained.",
      restore:"Restore this archived challenge as a private draft? It will not be scheduled automatically.",
      pause:"Pause this challenge now? Student timers freeze, new entries and answer submissions stop, and existing scores remain unchanged.",
      resume:"Resume this challenge? The pause duration will be added to outstanding timers and the closing time; previously submitted attempts remain unchanged.",
      reopen:"Reopen this same elapsed challenge for "+minutes+" minutes? Existing submissions remain intact and only students who never attempted it may enter. Previously expired attempts are finalized, not reset.",
      end:"End this running challenge now? New entries will stop, submitted scores will remain, and in-progress attempts will be closed using only answers saved to the server. This cannot be undone. Standings and rewards will NOT be published automatically.",
    }
    if(!window.confirm(confirmation[action]))return
    const result=await send({action,id:round.id,revision:round.draft_revision,...(["end","pause","resume","reopen"].includes(action)?{confirm:true}:{}),...(action==="reopen"?{minutes}:{})})
    if(!result?.round)return
    setRows(items=>items.map(item=>item.id===round.id?{...item,...result.round}:item))
    if(action==="schedule")setSelectedId(round.id)
    if(action==="unschedule")setSelectedId(value=>value===round.id?null:value)
    setStatus({schedule:"Challenge scheduled.",unschedule:"Schedule cancelled. You can edit and reschedule this private draft.",archive:"Draft archived. Restore it from Archived drafts anytime.",restore:"Draft restored privately.",end:"Challenge ended. Existing scores retained; check Student submissions. Standings and rewards are not automatically published.",pause:"Challenge paused. Student timers are frozen.",resume:"Challenge resumed. Outstanding timers extended.",reopen:"Same challenge reopened. Existing attempts and scores preserved."}[action])
    if(action==="end")setReportId(round.id)
    router.refresh()
  }
  const controlsDisabled=busy||editing||Boolean(builder)
  const activeRows=rows.filter(row=>!row.archived_at)
  const archivedRows=rows.filter(row=>Boolean(row.archived_at))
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
      {activeRows.length===0 && <li className="p-4 text-slate-300">No active drafts or challenges.</li>}
      {activeRows.map(round=>{
        const isSelected=round.id===selectedId
        const future=Date.parse(round.opens_at)>now
        const effectiveClose=round.effective_closes_at??round.closes_at
        const paused=Boolean(round.paused_at)
        const ended=Boolean(round.ended_at)||(!paused&&Date.parse(effectiveClose)<=now)
        const isDraft=round.state==="draft"&&!isSelected
        const cancellable=isSelected&&round.state==="open"&&future
        const endable=isSelected&&round.state==="open"&&!future
        const label=isDraft?"Private draft":cancellable?"Scheduled · not yet open":paused?"Paused · timers frozen":ended||round.state==="closed"?(round.state==="open"?"Time ended · ready to finalize":"Closed · protected"):round.state==="open"&&future?"Upcoming · not selected · protected":round.state==="open"?"Open · protected":round.state
        return <li key={round.id} className="space-y-3 p-4">
          <div><h3 className="font-semibold">{round.title}</h3>
            <p className="text-sm text-slate-300">{label} {isSelected?"· Selected":""} · {localTime(round.opens_at)} to {localTime(effectiveClose)} WAT · {round.duration_seconds / 60} min</p>{round.effective_closes_at&&<p className="text-sm text-slate-400">Original scheduled close: {localTime(round.closes_at)} WAT</p>}{paused&&round.paused_at&&<p className="text-sm text-cyan-200">Paused {localTime(round.paused_at)} WAT · timers frozen</p>}{round.ended_at&&<p className="text-sm text-cyan-200">Ended {localTime(round.ended_at)} WAT</p>}</div>
          {isDraft?<div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={controlsDisabled} onClick={()=>void openDraft(round.id)} className={button}>Edit draft</button>
              <button type="button" disabled={controlsDisabled||!future} onClick={()=>void lifecycle(round,"schedule")} className={primary}>Schedule challenge</button>
              <button type="button" disabled={controlsDisabled} onClick={()=>void lifecycle(round,"archive")} className="min-h-11 rounded-lg border border-rose-400/40 px-4 font-semibold text-rose-200 disabled:opacity-50">Delete draft (Archive)</button>
            </div>
            {!future&&<p className="text-xs text-slate-400">Edit the dates to schedule this draft in the future.</p>}
          </div>:cancellable?<div className="space-y-2">
            <button type="button" disabled={controlsDisabled} onClick={()=>void lifecycle(round,"unschedule")} className={button}>Cancel schedule</button>
            <p className="text-xs text-slate-300">Cancel before opening if no student attempts exist. The database checks eligibility before returning it to drafts.</p>
          </div>:endable?<div className="space-y-2">
            <div className="flex flex-wrap gap-2">{paused?<button type="button" disabled={controlsDisabled} onClick={()=>void lifecycle(round,"resume")} className={primary}>Resume challenge</button>:ended?<button type="button" disabled={controlsDisabled} onClick={()=>void lifecycle(round,"reopen")} className={primary}>Reopen same challenge</button>:<button type="button" disabled={controlsDisabled} onClick={()=>void lifecycle(round,"pause")} className={primary}>Pause challenge</button>}
            <button type="button" disabled={controlsDisabled} onClick={()=>void lifecycle(round,"end")} className="min-h-11 rounded-lg border border-rose-400/50 px-4 font-bold text-rose-200 disabled:opacity-50">{ended?"Finalize ended challenge":"End permanently"}</button></div>
            <p className="text-xs text-slate-300">Pause freezes timers; resume restores remaining time. Reopening an elapsed round never resets old submissions. Ending permanently seals saved answers and cannot be reversed.</p>
          </div>:<p className="text-xs text-slate-400">{future&&!isSelected&&round.state==="open"?"This previously scheduled round is not selected and remains protected.":"Once opened, attempted or completed, challenge questions and dates cannot be edited or deleted. Student history is retained."}</p>}
          {round.state!=="draft"&&<button type="button" disabled={controlsDisabled} onClick={()=>setReportId(v=>v===round.id?null:round.id)} className={button} aria-expanded={reportId===round.id}>{reportId===round.id?"Hide submissions":"Student submissions"}</button>}
          {reportId===round.id&&<ChallengeReports key={round.id+":"+round.draft_revision} roundId={round.id} title={round.title} onClose={()=>setReportId(null)}/>}

        </li>
      })}
    </ul>
    {archivedRows.length>0&&<details className="rounded-2xl border border-slate-700 bg-slate-900 p-4">
      <summary className="cursor-pointer font-semibold">Archived drafts ({archivedRows.length})</summary>
      <p className="mt-2 text-sm text-slate-300">Archived drafts are private and cannot be scheduled until restored.</p>
      <ul className="mt-2 divide-y divide-slate-700">{archivedRows.map(round=><li key={round.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div><h3 className="font-semibold">{round.title}</h3><p className="text-xs text-slate-400">Archived {localTime(round.archived_at!)} WAT</p></div>
        <button type="button" disabled={controlsDisabled} onClick={()=>void lifecycle(round,"restore")} className={button}>Restore draft</button>
      </li>)}</ul>
    </details>}
  </section>
}
