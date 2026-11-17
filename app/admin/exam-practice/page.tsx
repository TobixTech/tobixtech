"use client"

import { useState } from "react"

type Preview = { valid_rows?: number; errors?: {row:number;message:string}[]; preview?: unknown[]; imported?: number; error?: string }

export default function CbtImportPage() {
  const [examSetId,setExamSetId] = useState("")
  const [csv,setCsv] = useState("")
  const [result,setResult] = useState<Preview|null>(null)
  const [loading,setLoading] = useState(false)
  const [reviewed,setReviewed] = useState(false)

  async function run(preview:boolean) {
    setLoading(true)
    setResult(null)
    try {
      const response = await fetch("/api/admin/cbt/import",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({exam_set_id:examSetId,csv,preview}),
      })
      const data = (await response.json()) as Preview
      if (!response.ok && !data.error) data.error="Request failed"
      setResult(data)
      if (preview) setReviewed((data.errors?.length ?? 0) === 0 && (data.valid_rows ?? 0)>0)
      else setReviewed(false)
    } catch {
      setResult({error:"Could not reach the import API"})
    } finally {setLoading(false)}
  }

  return <main className="mx-auto max-w-3xl px-4 py-8 text-slate-900">
    <h1 className="text-2xl font-semibold">CBT question import</h1>
    <p className="mt-2 text-sm text-slate-600">Phase 1 admin tool. Imports questions into a <strong>draft</strong> exam set only. No live exam questions are replaced.</p>
    <label className="mt-6 block text-sm font-medium" htmlFor="exam-set">Draft exam set ID</label>
    <input id="exam-set" value={examSetId} onChange={e=>{setExamSetId(e.target.value);setReviewed(false)}}
      placeholder="UUID of the draft exam set" className="mt-1 w-full rounded-lg border border-slate-300 p-3" />
    <label className="mt-5 block text-sm font-medium" htmlFor="csv-file">Question CSV</label>
    <input id="csv-file" type="file" accept=".csv,text/csv" className="mt-1 block w-full rounded-lg border border-slate-300 p-3"
      onChange={async e=>{
        setReviewed(false)
        setResult(null)
        const file=e.target.files?.[0]
        if(!file){setCsv("");return}
        if(file.size>1_400_000){setResult({error:"Use a CSV under 1.4 MB"});setCsv("");return}
        setCsv(await file.text())
      }} />
    <p className="mt-2 text-xs text-slate-600">Required headers: question_text, option_a, option_b, option_c, option_d, correct_option. Optional: explanation, topic, difficulty.</p>
    <div className="mt-5 flex flex-wrap gap-3">
      <button disabled={loading || !csv} onClick={()=>run(true)} className="min-h-11 rounded-lg bg-cyan-700 px-5 py-2 text-white disabled:opacity-50">Preview and validate</button>
      <button disabled={loading || !reviewed || !examSetId} onClick={()=>run(false)} className="min-h-11 rounded-lg bg-slate-900 px-5 py-2 text-white disabled:opacity-50">Import into draft</button>
    </div>
    {result && <section aria-live="polite" className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
      {result.error && <p className="font-medium text-red-700">{result.error}</p>}
      {result.valid_rows!==undefined && <p>{result.valid_rows} valid question rows found.</p>}
      {result.imported!==undefined && <p className="font-medium text-emerald-700">{result.imported} questions imported successfully into draft.</p>}
      {(result.errors?.length ?? 0)>0 && <>
        <p className="mt-2 font-medium text-amber-800">{result.errors?.length} row errors. Fix these before importing:</p>
        <ul className="mt-2 max-h-64 list-disc overflow-auto pl-5 text-sm">{result.errors?.map((error,i)=><li key={i}>Row {error.row}: {error.message}</li>)}</ul>
      </>}
      {(result.preview?.length ?? 0)>0 && <details className="mt-3"><summary className="cursor-pointer">Show first 10 validated rows</summary><pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap text-xs">{JSON.stringify(result.preview,null,2)}</pre></details>}
    </section>}
  </main>
}
