"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Check, RefreshCw, Snowflake, Sun, CalendarDays, ShieldAlert, Layers3 } from "lucide-react"

type Semester="first"|"second"|"both"|"unspecified"
type Classic={id:string;title:string;subject:string;level:string;published:boolean;semester:Semester;is_frozen:boolean}
type Cbt={id:string;title:string;publish_status:string;semester:Semester;is_frozen:boolean}
type Engine="classic"|"cbt"
const semesterNames:Record<Semester,string>={
  first:"First semester",second:"Second semester",both:"Both semesters",unspecified:"Not assigned"
}
const input="min-h-11 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-100 outline-none focus:border-cyan-400"
export function SemesterFreezeTab(){
  const [classic,setClassic]=useState<Classic[]>([])
  const [cbt,setCbt]=useState<Cbt[]>([])
  const [loading,setLoading]=useState(true)
  const [busy,setBusy]=useState("")
  const [error,setError]=useState("")
  const [notice,setNotice]=useState("")
  const [engine,setEngine]=useState<Engine>("classic")
  const [semester,setSemester]=useState<Semester|"all">("all")
  const [search,setSearch]=useState("")
  const refresh=useCallback(async()=>{
    setLoading(true);setError("")
    try{
      const response=await fetch("/api/admin/exam-freeze",{cache:"no-store"})
      const data=await response.json().catch(()=>null)
      if(!response.ok)throw new Error(data?.error||"Unable to load semester controls")
      setClassic(data.classic||[]);setCbt(data.cbt||[])
    }catch(err){setError(err instanceof Error?err.message:"Could not load exams")}
    finally{setLoading(false)}
  },[])
  useEffect(()=>{void refresh()},[refresh])
  const exams=engine==="classic"?classic:cbt
  const visible=useMemo(()=>exams.filter(x=>
    (semester==="all"||x.semester===semester)&&
    (!search||x.title.toLowerCase().includes(search.toLowerCase()))
  ),[exams,semester,search])
  const published=(e:Classic|Cbt)=>"published" in e?e.published:e.publish_status==="published"

  async function update(id:string,changes:{is_frozen?:boolean;semester?:Semester}){
    if(busy)return
    setBusy(id);setError("");setNotice("")
    try{
      const response=await fetch("/api/admin/exam-freeze",{
        method:"PATCH",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action:"update",kind:engine,id,...changes}),
      })
      const data=await response.json().catch(()=>null)
      if(!response.ok)throw new Error(data?.error||"Update failed")
      const patch=(list:Classic[]|Cbt[])=>list.map(row=>row.id===id?{...row,...changes}:row)
      if(engine==="classic")setClassic(old=>patch(old) as Classic[])
      else setCbt(old=>patch(old) as Cbt[])
      setNotice("Exam availability saved.")
    }catch(err){setError(err instanceof Error?err.message:"Unable to save")}
    finally{setBusy("")}
  }
  async function bulk(which:"first"|"second",freeze:boolean){
    if(busy)return
    const label=semesterNames[which]
    const verb=freeze?"FREEZE":"UNFREEZE"
    const count=exams.filter(e=>e.semester===which&&published(e)).length
    if(!count){setNotice(`No published ${label.toLowerCase()} exams in this engine.`);return}
    if(!window.confirm(`${verb} ${count} published ${label.toLowerCase()} exam(s) in ${engine==="classic"?"Classic":"New"} CBT? This changes availability immediately after deployment.`))return
    setBusy(which);setNotice("");setError("")
    try{
      const response=await fetch("/api/admin/exam-freeze",{
        method:"PATCH",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action:"bulk",kind:engine,semester:which,is_frozen:freeze,confirm:true}),
      })
      const data=await response.json().catch(()=>null)
      if(!response.ok)throw new Error(data?.error||"Bulk update failed")
      setNotice(`${data.updated} ${label.toLowerCase()} exam(s) ${freeze?"frozen":"unfrozen"}.`)
      await refresh()
    }catch(err){setError(err instanceof Error?err.message:"Unable to update semester")}
    finally{setBusy("")}
  }

  return <section className="space-y-5 text-white">
    <header className="relative overflow-hidden rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-[#062436] to-[#14213f] p-5 sm:p-7">
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-16 h-64 w-64 rounded-full bg-cyan-300/10 blur-3xl"/>
      <div className="relative">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.14em] text-cyan-300"><Snowflake size={17}/> Semester availability</p>
        <h2 className="mt-3 text-2xl font-extrabold">Freeze / Unfreeze exams</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">Publishing makes a set visible. Freezing keeps it visible in the catalog, but prevents new attempts. Existing submitted results remain available. This does not automatically run on a calendar.</p>
      </div>
    </header>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Exam engine</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={()=>setEngine("classic")} className={`min-h-11 rounded-xl px-4 text-sm font-semibold ${engine==="classic"?"bg-cyan-400 text-slate-950":"bg-slate-800 text-slate-300"}`}>Classic CBT ({classic.length})</button>
          <button onClick={()=>setEngine("cbt")} className={`min-h-11 rounded-xl px-4 text-sm font-semibold ${engine==="cbt"?"bg-cyan-400 text-slate-950":"bg-slate-800 text-slate-300"}`}>New CBT ({cbt.length})</button>
        </div>
      </div>
      <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-400"><CalendarDays size={15}/> Semester switch</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(["first","second"] as const).map(which=><div key={which} className="flex flex-wrap gap-1.5">
            <button type="button" disabled={!!busy||loading} onClick={()=>void bulk(which,true)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-400/10 px-3 text-xs font-bold text-sky-200 disabled:opacity-50">
              <Snowflake size={15}/> Freeze {which}
            </button>
            <button type="button" disabled={!!busy||loading} onClick={()=>void bulk(which,false)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-amber-300/20 bg-amber-300/10 px-3 text-xs font-bold text-amber-200 disabled:opacity-50">
              <Sun size={15}/> Open {which}
            </button>
          </div>)}
        </div>
      </div>
    </div>
    {error&&<p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-200">{error}</p>}
    {notice&&<p role="status" className="flex items-center gap-2 rounded-xl border border-green-400/20 bg-green-400/10 p-4 text-sm text-green-200"><Check size={16}/>{notice}</p>}
    <div className="flex flex-wrap gap-3">
      <input aria-label="Find exam" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find exam…" className={`${input} min-w-[180px] flex-1`}/>
      <select aria-label="Filter by semester" value={semester} onChange={e=>setSemester(e.target.value as Semester|"all")} className={input}>
        <option value="all">All semesters</option>{(Object.keys(semesterNames) as Semester[]).map(s=><option key={s} value={s}>{semesterNames[s]}</option>)}
      </select>
      <button onClick={()=>void refresh()} disabled={loading} className={`${input} inline-flex items-center gap-2 disabled:opacity-50`}><RefreshCw size={16}/> Refresh</button>
    </div>
    {loading?<p className="rounded-xl border border-slate-700 bg-slate-900 p-6 text-sm text-slate-300">Loading semester availability…</p>
      :visible.length?<div className="grid gap-3 lg:grid-cols-2">
        {visible.map(exam=><article key={exam.id} className={`rounded-2xl border p-5 transition ${exam.is_frozen?"border-cyan-400/40 bg-sky-400/[.07]":"border-slate-800 bg-slate-900"}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="break-words text-sm font-bold">{exam.title}</h3>
              <p className="mt-2 flex items-center gap-2 text-xs text-slate-400"><Layers3 size={14}/>{semesterNames[exam.semester]}</p>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${!published(exam)?"bg-slate-800 text-slate-300":exam.is_frozen?"bg-cyan-400/20 text-cyan-200":"bg-emerald-400/10 text-emerald-300"}`}>
              {!published(exam)?"Unpublished":exam.is_frozen?"Frozen":"Live"}
            </span>
          </div>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <label className="min-w-[150px] flex-1 text-xs text-slate-400">Semester
              <select value={exam.semester} disabled={!!busy} onChange={e=>void update(exam.id,{semester:e.target.value as Semester})}
                className={`${input} mt-1 block w-full disabled:opacity-50`}>
                {(Object.keys(semesterNames) as Semester[]).map(s=><option key={s} value={s}>{semesterNames[s]}</option>)}
              </select>
            </label>
            <button type="button" disabled={!!busy} onClick={()=>void update(exam.id,{is_frozen:!exam.is_frozen})}
              className={`inline-flex min-h-11 min-w-[130px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold disabled:opacity-50 ${exam.is_frozen?"bg-amber-300 text-slate-950":"bg-cyan-300 text-slate-950"}`}>
              {exam.is_frozen?<><Sun size={17}/> Unfreeze</>:<><Snowflake size={17}/> Freeze</>}
            </button>
          </div>
        </article>)}
      </div>:<p className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">No exams match these filters.</p>}
    <p className="text-xs leading-6 text-slate-500">First assign the semester to each exam, then use the bulk controls. Draft exams are never shown publicly. Admin access requires the server-managed app_metadata.role = admin, not user-editable profile flags.</p>
  </section>
}
