"use client"
import { useEffect,useRef,useState,type FormEvent } from "react"
import type { BuilderDraft,BuilderGroup,BuilderTrack,EligibleBank } from "@/app/api/admin/unibix/weekly-cbt-builder/model"

const levels=["easy","medium","hard","unknown"] as const
const inputClass="w-full rounded-xl border border-slate-600 bg-slate-950 px-3 py-2 text-slate-100"
const button="min-h-11 rounded-xl border border-cyan-500/50 px-4 font-semibold text-cyan-100 disabled:opacity-50"
const primary="min-h-11 rounded-xl bg-cyan-300 px-4 font-bold text-slate-950 disabled:opacity-50"
const total=(g:BuilderGroup)=>levels.reduce((n,k)=>n+g.quotas[k],0)
const newGroup=():BuilderGroup=>({subject:"",bankIds:[],quotas:{easy:0,medium:0,hard:0,unknown:0}})
const newTrack=(kind:"mixed"|"subject"):BuilderTrack=>({
  title:kind==="mixed"?"Mixed challenge":"Subject challenge",kind,prizeEligible:kind==="mixed",durationSeconds:900,
  groups:kind==="mixed"?[newGroup(),newGroup()]:[newGroup()],
})
const inputTime=(value:string)=>new Date(Date.parse(value)+3_600_000).toISOString().slice(0,16)
export async function builderRequest(body:object,signal?:AbortSignal){
  const response=await fetch("/api/admin/unibix/weekly-cbt-builder",{
    method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal,
  })
  const data=await response.json()
  if(!response.ok)throw new Error(data.error||"Could not load the builder.")
  return data
}
export function WeeklyChallengeBuilder({draft,onClose,onSaved}:{draft:BuilderDraft|null;onClose:()=>void;onSaved:()=>void}){
  const [tracks,setTracks]=useState<BuilderTrack[]>(()=>draft?.tracks??[newTrack("mixed")])
  const [target,setTarget]=useState<[number,number]>([0,0])
  const [search,setSearch]=useState("")
  const [banks,setBanks]=useState<EligibleBank[]>([])
  const [known,setKnown]=useState<Record<string,EligibleBank>>({})
  const [offset,setOffset]=useState(0)
  const [loading,setLoading]=useState(true)
  const [busy,setBusy]=useState(false)
  const [status,setStatus]=useState("")
  const flight=useRef(false)
  const picker=useRef<HTMLFieldSetElement>(null)
  useEffect(()=>{
    const controller=new AbortController()
    const timer=window.setTimeout(()=>{
      setLoading(true)
      builderRequest({action:"banks",search,offset},controller.signal).then(data=>{
        if(controller.signal.aborted)return
        const next=Array.isArray(data.banks)?data.banks as EligibleBank[]:[]
        setBanks(next);setKnown(previous=>({...previous,...Object.fromEntries(next.map(b=>[b.id,b]))}))
      }).catch(e=>{if(!controller.signal.aborted){setBanks([]);setStatus(e instanceof Error?e.message:"Could not search banks.")}})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false)})
    },200)
    return()=>{window.clearTimeout(timer);controller.abort()}
  },[search,offset])
  const current=tracks[target[0]]?.groups[target[1]]
  const updateTrack=(i:number,fn:(track:BuilderTrack)=>BuilderTrack)=>setTracks(items=>items.map((t,index)=>index===i?fn(t):t))
  const updateGroup=(i:number,j:number,values:Partial<BuilderGroup>)=>updateTrack(i,t=>({...t,groups:t.groups.map((g,index)=>index===j?{...g,...values}:g)}))
  function toggleBank(bank:EligibleBank) {
    if(!current)return
    const ids=current.bankIds
    if(ids.includes(bank.id)){updateGroup(...target,{bankIds:ids.filter(id=>id!==bank.id)});return}
    if(ids.length>=20){setStatus("Select at most 20 banks per subject.");return}
    if(tracks[target[0]].groups.some((g,j)=>j!==target[1]&&g.bankIds.includes(bank.id))){setStatus("This bank is already assigned to another subject in this track.");return}
    updateGroup(...target,{bankIds:[...ids,bank.id],subject:current.subject||bank.course_code||bank.title.slice(0,80)})
  }
  const removeGroup=(i:number,j:number)=>{updateTrack(i,t=>({...t,groups:t.groups.filter((_,index)=>index!==j)}));setTarget([0,0])}
  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(flight.current)return
    const form=new FormData(event.currentTarget)
    const opens=new Date(String(form.get("opensAt"))+"+01:00"),closes=new Date(String(form.get("closesAt"))+"+01:00")
    if(!Number.isFinite(opens.getTime())||!Number.isFinite(closes.getTime())){setStatus("Enter valid opening and closing times.");return}
    if(tracks.some(t=>t.groups.some(g=>!g.bankIds.length||!g.subject.trim()||total(g)===0))){setStatus("Choose at least one eligible bank and a non-zero question quota for each subject.");return}
    flight.current=true;setBusy(true);setStatus("")
    try{
      await builderRequest({...(draft?{action:"edit",id:draft.id,revision:draft.draft_revision}:{action:"create"}),title:form.get("title"),opensAt:opens.toISOString(),closesAt:closes.toISOString(),tracks})
      onSaved()
    }catch(e){setStatus(e instanceof Error?e.message:"Could not save the draft.")}
    finally{flight.current=false;setBusy(false)}
  }
  return <form onSubmit={event=>void save(event)} className="space-y-5 rounded-2xl border border-slate-700 bg-slate-900 p-4 sm:p-5">
    <header className="space-y-2"><p className="text-xs font-bold uppercase tracking-wider text-cyan-300">Question-bank builder</p>
      <h2 className="text-xl font-semibold">{draft?"Edit challenge builder draft":"Build a challenge from existing banks"}</h2>
      <p className="text-sm text-slate-300">Choose eligible practice banks, set a balanced draw for each track and save a private draft. Scheduling locks the pool; students receive individual question and answer-option orderings.</p></header>
    <label className="block">Challenge title<input name="title" className={inputClass} required minLength={3} maxLength={120} defaultValue={draft?.title}/></label>
    <div className="grid gap-3 sm:grid-cols-2">
      <label>Opens (WAT)<input name="opensAt" type="datetime-local" required className={inputClass} defaultValue={draft?inputTime(draft.opens_at):undefined}/></label>
      <label>Closes (WAT)<input name="closesAt" type="datetime-local" required className={inputClass} defaultValue={draft?inputTime(draft.closes_at):undefined}/></label>
    </div>
    {tracks.map((track,i)=><fieldset key={i} className="space-y-3 rounded-xl border border-slate-700 p-3 sm:p-4">
      <legend className="px-1 font-semibold">{track.kind==="mixed"?"Official mixed track":"Subject track "+i}</legend>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-cyan-950 px-3 py-1 text-xs text-cyan-200">{track.prizeEligible?"Prize-eligible lane (no award configured)":"Practice only · no prize"}</span>
        <span className="text-xs text-slate-300">{track.groups.reduce((n,g)=>n+total(g),0)} questions</span>
        {i>0&&<button type="button" className={button+" ml-auto"} onClick={()=>{setTracks(items=>items.filter((_,k)=>k!==i));setTarget([0,0])}}>Remove track</button>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Track title<input className={inputClass} required minLength={2} maxLength={80} value={track.title} onChange={e=>updateTrack(i,t=>({...t,title:e.target.value}))}/></label>
        <label>Minutes per attempt<input type="number" className={inputClass} min={1} max={60} required value={track.durationSeconds/60} onChange={e=>updateTrack(i,t=>({...t,durationSeconds:Number(e.target.value)*60}))}/></label>
      </div>
      {track.groups.map((group,j)=>{
        const active=i===target[0]&&j===target[1]
        const available=Object.fromEntries(levels.map(level=>[level,group.bankIds.reduce((n,id)=>n+(known[id]?.counts?.[level]??0),0)]))
        const allKnown=group.bankIds.every(id=>known[id])
        return <div key={j} className={"space-y-3 rounded-xl border p-3 "+(active?"border-cyan-300":"border-slate-700")}>
          <div className="flex flex-wrap justify-between gap-2"><span className="font-semibold">Subject {j+1}</span>
            <div className="flex gap-2"><button type="button" className={button} onClick={()=>{setTarget([i,j]);picker.current?.scrollIntoView({block:"start",behavior:"auto"})}} aria-pressed={active}><span>{active?"Bank picker selected":"Pick banks"}</span></button>
              {track.kind==="mixed"&&track.groups.length>2&&<button type="button" className={button} onClick={()=>removeGroup(i,j)}>Remove</button>}</div></div>
          <label>Subject label<input className={inputClass} value={group.subject} required maxLength={80} onChange={e=>updateGroup(i,j,{subject:e.target.value})}/></label>
          <div className="flex flex-wrap gap-2 text-xs">{group.bankIds.length===0?<span className="text-slate-400">No banks selected</span>:group.bankIds.map(id=><button key={id} type="button" onClick={()=>updateGroup(i,j,{bankIds:group.bankIds.filter(x=>x!==id)})} className="min-h-11 rounded-lg bg-slate-800 px-3 text-cyan-100" aria-label={"Remove "+(known[id]?.title??"selected bank")}>{known[id]?.course_code||known[id]?.title||("Bank "+id.slice(0,8))} ×</button>)}</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{levels.map(level=><label key={level} className="text-sm capitalize">{level==="unknown"?"Unclassified":level}
            <input className={inputClass} type="number" min={0} max={30} required value={group.quotas[level]}
              onChange={e=>updateGroup(i,j,{quotas:{...group.quotas,[level]:Number(e.target.value)}})}/>
            {allKnown&&<span className={group.quotas[level]>available[level]?"text-amber-300":"text-slate-400"}>{available[level]} available*</span>}</label>)}</div>
          <p className="text-xs text-slate-300">{total(group)} questions per attempt from this subject</p>
        </div>
      })}
      {track.kind==="mixed"&&<button type="button" disabled={track.groups.length>=10} className={button} onClick={()=>{updateTrack(i,t=>({...t,groups:[...t.groups,newGroup()]}));setTarget([i,track.groups.length])}}>+ Add subject</button>}
    </fieldset>)}
    <button type="button" disabled={tracks.length>=10} className={button} onClick={()=>{setTracks(items=>[...items,newTrack("subject")]);setTarget([tracks.length,0])}}>+ Add subject track</button>
    <fieldset ref={picker} className="scroll-mt-20 space-y-3 rounded-xl border border-cyan-700/60 p-3 sm:p-4">
      <legend className="px-2 font-semibold text-cyan-200">Eligible bank picker</legend>
      <p className="text-sm text-slate-300">Assign to {tracks[target[0]]?.title||"track"} / {current?.subject||"Subject "+(target[1]+1)}. Only published, verified, unfrozen eligible banks appear. *Counts are estimates before duplicate removal; saving and scheduling verify exact available pools.</p>
      <label>Search by course code, title or department<input type="search" className={inputClass} value={search} maxLength={120} onChange={e=>{setOffset(0);setSearch(e.target.value)}}/></label>
      {loading?<p role="status" className="text-sm text-slate-300">Loading eligible banks…</p>:banks.length===0?<p className="text-sm text-slate-300">No eligible banks match this search.</p>:
        <ul className="max-h-80 divide-y divide-slate-700 overflow-y-auto rounded-lg border border-slate-700">
          {banks.map(bank=><li key={bank.id}><label className="flex cursor-pointer items-start gap-3 p-3"><input type="checkbox" className="mt-1 h-5 w-5 accent-cyan-400" checked={Boolean(current?.bankIds.includes(bank.id))} onChange={()=>toggleBank(bank)}/>
            <span className="min-w-0 flex-1"><span className="block font-semibold">{bank.course_code} · {bank.title}</span><span className="block text-xs text-slate-300">{bank.department} · {bank.level}L</span>
              <span className="block text-xs text-slate-400">{levels.map(l=>(bank.counts?.[l]??0)+" "+l).join(" · ")}</span></span></label></li>)}
        </ul>}
      <div className="flex items-center gap-2"><button type="button" className={button} disabled={loading||offset===0} onClick={()=>setOffset(v=>Math.max(0,v-30))}>Previous</button><button type="button" className={button} disabled={loading||banks.length<30} onClick={()=>setOffset(v=>v+30)}>Next</button></div>
    </fieldset>
    <p className="text-xs text-slate-300">Saved drafts remain private until scheduled. Results and review signals do not automatically disqualify students.</p>
    {status&&<p role="alert" className="text-sm text-amber-200">{status}</p>}
    <div className="flex flex-wrap gap-2"><button type="submit" className={primary} disabled={busy}>{busy?"Saving…":"Save private draft"}</button><button type="button" disabled={busy} className={button} onClick={onClose}>Close builder</button></div>
  </form>
}
