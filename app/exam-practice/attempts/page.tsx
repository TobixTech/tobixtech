"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"

type Attempt={
  attempt_id:string;exam_set_id:string;exam_title:string
  status:"in_progress"|"submitted";mode:"practice"|"exam"
  started_at:string;submitted_at:string|null;percentage:number|null
  total_questions:number;correct_answers:number|null
}
function dateText(value:string){
  const parsed=new Date(value)
  return Number.isNaN(parsed.getTime())?"Unknown date":parsed.toLocaleDateString()
}
export default function MyAttemptsPage(){
  const [attempts,setAttempts]=useState<Attempt[]>([])
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState("")
  const db=useState(()=>createClient())[0]
  const load=useCallback(async()=>{
    setLoading(true);setError("")
    const {data:{user}}=await db.auth.getUser()
    if(!user){setError("Sign in to see your exam history.");setLoading(false);return}
    const {data,error:loadError}=await db.rpc("cbt_get_recent_attempts",{p_limit:30})
    if(loadError||!Array.isArray(data))setError("Unable to load your attempts. Please check your connection and migration status.")
    else setAttempts(data as Attempt[])
    setLoading(false)
  },[db])
  useEffect(()=>{void load()},[load])
  return <main className="mx-auto min-h-screen max-w-3xl px-4 pb-28 pt-8 text-slate-900 lg:pt-28">
    <Link href="/exam-practice" className="text-sm font-semibold text-cyan-800 underline">Back to Study</Link>
    <h1 className="mt-6 text-2xl font-bold">My CBT attempts</h1>
    <p className="mt-2 text-sm text-slate-600">Resume unfinished tests or review completed scores. Only your own attempts appear here.</p>
    {loading&&<p className="mt-8 text-slate-600" role="status">Loading attempts…</p>}
    {error&&<div role="alert" className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      {error} <Link href="/auth/login" className="font-semibold underline">Sign in</Link>
    </div>}
    {!loading&&!error&&!attempts.length&&<div className="mt-7 rounded-xl border border-slate-200 bg-white p-6">
      <p className="font-semibold">No attempts yet</p>
      <p className="mt-2 text-sm text-slate-600">Start a CBT test from a course to see your progress here.</p>
      <Link href="/exam-practice" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-cyan-800 px-5 text-sm font-semibold text-white">Find a course</Link>
    </div>}
    <div className="mt-6 space-y-3">
      {attempts.map(item=><article key={item.attempt_id} className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase text-cyan-800">{item.mode} · {dateText(item.started_at)}</p>
            <h2 className="mt-2 text-base font-bold">{item.exam_title}</h2>
            <p className="mt-2 text-sm text-slate-600">{item.status==="submitted"
              ? `Score: ${Number(item.percentage??0).toFixed(1)}% · ${item.correct_answers??0}/${item.total_questions} correct`
              : "In progress"}</p>
          </div>
          <Link href={item.status==="submitted"?`/exam-practice/result/${item.attempt_id}`:`/exam-practice/test/${item.attempt_id}`}
            className="inline-flex min-h-11 items-center rounded-lg bg-cyan-800 px-4 text-sm font-semibold text-white">
            {item.status==="submitted"?"View results":"Resume test"}
          </Link>
        </div>
      </article>)}
    </div>
  </main>
}
