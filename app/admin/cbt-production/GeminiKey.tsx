"use client"
import {useState} from "react"

export default function GeminiKey(){
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState("")
  return <form className="rounded-xl border p-4 space-y-3" autoComplete="off" onSubmit={async event=>{
    event.preventDefault()
    if(busy)return
    const field=event.currentTarget.querySelector("input")!
    const candidate=field.value.trim()
    field.value=""
    setBusy(true)
    setMessage("")
    try {
      const response=await fetch("/api/admin/cbt-gemini",{method:"POST",headers:{"Content-Type":"application/json"},
        cache:"no-store",redirect:"error",body:JSON.stringify({candidate})})
      setMessage(response.status===204?"Saved securely. Gemini usage remains unchanged.":response.status===400?"Check the key copied from AI Studio.":"Could not save. Check admin access and Vault setup.")
    }catch{setMessage("Save could not be confirmed.")}finally{setBusy(false)}
  }}>
    <label htmlFor="gemini-key" className="font-semibold">Gemini API key</label>
    <p className="text-sm">Saving replaces the CBT key. You cannot view it here afterwards. Use a free-tier project.</p>
    <input id="gemini-key" className="w-full rounded-lg border bg-transparent p-3" type="password" required autoComplete="new-password" spellCheck={false} disabled={busy} placeholder="Paste your Gemini key"/>
    <button disabled={busy} className="rounded-lg bg-cyan-400 px-4 py-3 text-black">{busy?"Saving…":"Save Gemini key"}</button>
    <p role="status">{message}</p>
  </form>
}
