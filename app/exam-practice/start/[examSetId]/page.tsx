"use client"

import { useParams, useRouter } from "next/navigation"
import { useState } from "react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"

type Mode = "practice" | "exam"
export default function StartCbtPage() {
  const { examSetId } = useParams<{ examSetId: string }>()
  const router = useRouter()
  const [mode,setMode] = useState<Mode>("exam")
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState("")
  const [signIn,setSignIn] = useState(false)
  const start=async()=>{
    if(busy)return
    setBusy(true);setError("")
    try{
      const db=createClient()
      const {data:{user},error:authError}=await db.auth.getUser()
      if(authError || !user){setSignIn(true);setError("Sign in to start an exam.");return}
      const {data,error:rpcError}=await db.rpc("cbt_start_attempt",{
        p_exam_set_id:examSetId,p_mode:mode,
      })
      if(rpcError || !data || typeof data.attempt_id!=="string"){
        setError("This exam may be unpublished, incomplete, or the database migration has not been applied.")
        return
      }
      router.push(`/exam-practice/test/${data.attempt_id}`)
    }catch{setError("Unable to start this exam. Please try again.")}
    finally{setBusy(false)}
  }
  return <main className="mx-auto max-w-lg px-5 pb-28 pt-10 text-slate-900 lg:pt-28">
    <Link href="/exam-practice" className="text-sm text-cyan-800 underline">Back to study</Link>
    <h1 className="mt-6 text-2xl font-bold">Start CBT test</h1>
    <p className="mt-3 text-sm leading-relaxed text-slate-600">
      Practice gives feedback after each saved answer. Exam mode keeps correct answers hidden until submission.
      Past-question sets always use exam mode.
    </p>
    <fieldset className="mt-7 space-y-3"><legend className="font-semibold">Choose mode</legend>
      {(["exam","practice"] as const).map(value=><label key={value}
        className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border p-4 ${mode===value?"border-cyan-700 bg-cyan-50":"border-slate-200"}`}>
        <input type="radio" name="mode" checked={mode===value} onChange={()=>setMode(value)} className="accent-cyan-700"/>
        <span className="capitalize">{value}</span>
        <span className="text-xs text-slate-500">{value==="exam"?"Timed, no early feedback":"Untimed, immediate feedback"}</span>
      </label>)}
    </fieldset>
    <button onClick={()=>void start()} disabled={busy} className="mt-6 min-h-12 w-full rounded-xl bg-cyan-800 px-5 font-semibold text-white disabled:opacity-50">
      {busy?"Starting…":"Start test"}
    </button>
    {error && <p role="alert" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{error}</p>}
    {signIn && <Link href="/auth/login" className="mt-3 inline-block text-cyan-800 underline">Sign in</Link>}
  </main>
}
