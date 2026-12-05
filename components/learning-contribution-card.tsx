"use client"

import { useState, type FormEvent } from "react"

const input="mt-1 block w-full rounded-lg border bg-background p-2 text-sm"
export function LearningContributionCard() {
  const [kind,setKind]=useState("both")
  const sharing=kind==="pdf"||kind==="question_text"
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState("")
  const [failed,setFailed]=useState(false)
  const [signedOut,setSignedOut]=useState(false)
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if(busy)return
    const form=e.currentTarget
    setBusy(true);setMessage("");setFailed(false);setSignedOut(false)
    try {
      const r=await fetch("/api/learning-contributions",{method:"POST",body:new FormData(form)})
      const b=await r.json()
      if(r.status===401)setSignedOut(true)
      if(!r.ok)throw new Error(b.error||"Could not submit.")
      form.reset();setKind("both");setMessage(b.message)
    } catch(err){setFailed(true);setMessage(err instanceof Error?err.message:"Could not submit.")}
    finally{setBusy(false)}
  }
  return <details className="my-4 rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-3">
    <summary className="cursor-pointer font-semibold">Missing a course or have a past paper?</summary>
    <p className="mt-2 text-sm">Request a PDF, past questions or a guide. You can also send past questions for private review.</p>
    <form onSubmit={submit} className="mt-3 grid gap-3 sm:grid-cols-2">
      <label className="text-sm">Course code{!sharing&&" (optional for department requests)"}<input name="course_code" required={sharing} maxLength={32} placeholder="e.g. MTH 101" className={input}/></label>
      <label className="text-sm">Department<input name="department" required minLength={2} maxLength={100} className={input}/></label>
      <label className="text-sm sm:col-span-2">I want to<select name="kind" value={kind} onChange={e=>{setKind(e.target.value);setMessage("")}} className={input}>
        <option value="both">Request past questions and a study guide</option>
        <option value="past_questions">Request past questions</option>
        <option value="study_guide">Request a study guide</option>
        <option value="request_pdf">Request a past-paper PDF</option>
        <option value="question_text">Share past questions as text</option>
        <option value="pdf">Share a past-paper PDF</option>
      </select></label>
      {kind==="pdf"&&
        <label className="text-sm sm:col-span-2">PDF (up to 4 MB)<input type="file" name="file" accept=".pdf,application/pdf" required className={input}/></label>}
      {kind==="question_text"&&<label className="text-sm sm:col-span-2">Past questions<textarea name="question_text" rows={6} minLength={20} maxLength={12000} required placeholder="Paste the questions and any answer choices you have." className={input}/></label>}
      {sharing&&<label className="flex items-start gap-2 text-sm sm:col-span-2"><input type="checkbox" name="rights" value="yes" required className="mt-1"/>I’m allowed to share these questions. They contain no personal information or unreleased exam material.</label>}
      <label className="text-sm sm:col-span-2">Year or details (optional)<textarea name="notes" rows={2} maxLength={500} className={input}/></label>
      <div className="sm:col-span-2">
        <button disabled={busy} className="rounded-lg bg-cyan-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy?"Sending…":kind==="pdf"?"Send PDF for review":sharing?"Send questions for review":"Send request"}</button>
        {message&&<p role={failed?"alert":"status"} className="mt-2 text-sm">{message}{signedOut&&<> <a className="underline" href="/auth/login">Sign in</a>.</>}</p>}
      </div>
    </form>
  </details>
}
