"use client"
import Link from "next/link"
import { useEffect,useState } from "react"

type Entry={id:string;course_code:string|null;department:string;kind:string;file_name:string|null;question_text:string|null;notes:string|null;created_at:string}
const descriptions:Record<string,string>={past_questions:"Past questions request",study_guide:"Study guide request",both:"Past questions and study guide request",request_pdf:"Past-paper PDF request",pdf:"PDF contribution",question_text:"Pasted past questions"}
const endpoint="/api/admin/learning-contributions"
export default function LearningContributionsAdmin(){
  const [list,setList]=useState<Entry[]>([]), [status,setStatus]=useState("new"), [error,setError]=useState(""), [loading,setLoading]=useState(true), [saving,setSaving]=useState("")
  useEffect(()=>{
    const ac=new AbortController()
    setLoading(true);setList([]);setError("")
    fetch(endpoint+"?status="+status,{signal:ac.signal,cache:"no-store"}).then(async r=>{
      const b=await r.json();if(!r.ok)throw new Error(b.error)
      if(!ac.signal.aborted)setList(b.items)
    }).catch(e=>{if(!ac.signal.aborted)setError(e.message||"Could not load inbox.")}).finally(()=>{if(!ac.signal.aborted)setLoading(false)})
    return ()=>ac.abort()
  },[status])
  async function review(id:string,outcome:"reviewed"|"rejected"){
    setSaving(id);setError("")
    try{
      const r=await fetch(endpoint,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status:outcome})})
      const b=await r.json();if(!r.ok)throw new Error(b.error)
      setList(rows=>rows.filter(row=>row.id!==id))
    }catch(e){setError(e instanceof Error?e.message:"Could not save review.")}
    finally{setSaving("")}
  }
  return <main className="mx-auto max-w-4xl space-y-4 px-4 py-8">
    <Link href="/admin" className="text-sm underline">Back to Admin</Link>
    <h1 className="text-2xl font-bold">CBT requests &amp; contributions</h1>
    <p className="text-sm">Student uploads stay private. Opening or reviewing a contribution does not publish it. Treat submitted PDFs as untrusted files.</p>
    <label className="block text-sm">Status <select disabled={!!saving} value={status} onChange={e=>setStatus(e.target.value)} className="rounded border bg-background p-2"><option value="new">Awaiting review</option><option value="reviewed">Reviewed</option><option value="rejected">Rejected</option></select></label>
    {error&&<p role="alert">{error}</p>}
    {loading?<p role="status">Loading…</p>:!list.length?<p>No contributions in this queue.</p>:<ul className="space-y-3">
      {list.map(e=><li key={e.id} className="space-y-2 rounded-xl border p-4">
        <h2 className="font-semibold">{e.course_code ? e.course_code+" · " : ""}{e.department}</h2>
        <p className="text-sm">{descriptions[e.kind]} · <time dateTime={e.created_at}>{e.created_at.slice(0,10)}</time></p>
        {e.notes&&<p className="whitespace-pre-wrap break-words text-sm">{e.notes}</p>}
        {e.question_text&&<details className="rounded border p-3"><summary className="cursor-pointer text-sm font-medium">Read submitted questions</summary><p className="mt-2 max-h-72 overflow-y-auto whitespace-pre-wrap break-words text-sm">{e.question_text}</p></details>}
        {e.file_name&&status!=="rejected"&&<a href={endpoint+"?download="+e.id} className="block break-all text-sm underline" download>Download {e.file_name}</a>}
        {status==="new"&&<div className="flex gap-2"><button disabled={!!saving} onClick={()=>void review(e.id,"reviewed")} className="rounded border px-3 py-2 text-sm">Mark reviewed</button><button disabled={!!saving} onClick={()=>void review(e.id,"rejected")} className="rounded border px-3 py-2 text-sm">Reject</button></div>}
      </li>)}
    </ul>}
  </main>
}
