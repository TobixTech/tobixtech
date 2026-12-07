"use client"

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react"
import type { State } from "@/lib/unibix/release-model"
const api="/api/admin/unibix/releases"
const apkType="application/vnd.android.package-archive"

async function mutation(payload:Record<string,unknown>){
 const res=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)})
 const data=await res.json()
 if(!res.ok)throw Error(data.error??"Android release operation failed.")
 return data
}

const formatError=(error:unknown)=>error instanceof Error?error.message:"Android release operation failed."
const input="mt-1 block min-h-11 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2"
const button="min-h-11 rounded-lg bg-cyan-400 px-3 py-2 font-semibold text-slate-950 disabled:opacity-50"
export default function ReleasePanel(){
 const [state,setState]=useState<State|null>(null)
 const [enabled,setEnabled]=useState(false)
 const [busy,setBusy]=useState(false)
 const [msg,setMsg]=useState("")
 const [ticket,setTicket]=useState("")
 const [attest,setAttest]=useState(false)
 const guard=useRef(false)
 const load=useCallback(async()=>{
  try{
   const res=await fetch(api,{cache:"no-store"})
   if(!res.ok)throw Error("Couldn’t load the Android release.")
   const data=await res.json()
   setState(data.state??null)
   setEnabled(data.enabled===true)
  }catch(e){setMsg(formatError(e))}
 },[])
 useEffect(()=>{void load()},[load])

 async function run(fn:()=>Promise<void>){
  if(guard.current)return
  guard.current=true
  setBusy(true);setMsg("")
  try{await fn()}catch(e){setMsg(formatError(e))}
  finally{guard.current=false;setBusy(false)}
 }

 function stage(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  const f=new FormData(e.currentTarget)
  void run(async()=>{
   setTicket("");setAttest(false)
   const apk=f.get("apk")
   if(!(apk instanceof File)||apk.size<1024||apk.size>128*1024**2||!apk.name.toLowerCase().endsWith(".apk"))throw Error("Choose a signed APK between 1 KB and 128 MB.")
   const bytes=await apk.arrayBuffer()
   const sum=await crypto.subtle.digest("SHA-256",bytes)
   const sha256=Array.from(new Uint8Array(sum),b=>b.toString(16).padStart(2,"0")).join("")
   const days=f.get("days")
   const staged=await mutation({action:"stage",build:{version:String(f.get("version")??""),build:Number(f.get("build")),notes:String(f.get("notes")??""),sha256,size:apk.size,forceAfterDays:days?Number(days):null}})
   const url=new URL(staged.url)
   if(url.protocol!=="https:"||!url.hostname.endsWith(".r2.cloudflarestorage.com")||url.username||url.password||url.port)throw Error("Storage upload destination could not be verified.")
   const up=await fetch(url,{method:"PUT",headers:{"Content-Type":apkType,"If-None-Match":"*"},body:apk,credentials:"omit",redirect:"error"}).catch(()=>{throw Error("Couldn’t upload to release storage. Check the R2 browser upload settings.")})
   if(!up.ok)throw Error("Release storage didn’t accept the APK.")
   setTicket(staged.ticket)
   setMsg("APK staged privately. Confirm the signing checks, then publish.")
  })
 }
 function publish(){
  if(!ticket||!attest)return
  void run(async()=>{
   const data=await mutation({action:"publish",ticket,attest:true})
   setTicket("");setAttest(false)
   await load()
   setMsg("UniBix "+data.release.version+" is public. The website and update feed now use it.")
  })
 }
 function pause(){
  if(!state||!window.confirm(state.paused?"Make the public download and update prompts available again?":"Pause the public APK download and in-app update prompts?"))return
  void run(async()=>{
   await mutation({action:"set-paused",paused:!state.paused})
   await load()
  })
 }

 return <section className="space-y-4 rounded-2xl border border-slate-700 bg-slate-900 p-5">
  <h2 className="text-xl font-bold">Android releases</h2>
  <a className="text-sm text-cyan-300 underline" href="/unibix">Public UniBix page</a>
  {state&&<div className="space-y-2 rounded-xl bg-slate-800 p-3">
   <p>{state.current.version} · build {state.current.build}{state.paused?" · Paused":""}</p>
   <p className="break-all font-mono text-xs">SHA-256: {state.current.sha256}</p>
   {!state.paused&&<a href={state.current.url} className="block text-sm text-cyan-300">Download current APK</a>}
   {state.current.requiredAt&&<p className="text-sm">Required after {new Date(state.current.requiredAt).toLocaleString()}</p>}
   {enabled&&<button type="button" disabled={busy} className="min-h-11 text-sm text-cyan-300 disabled:opacity-50" onClick={pause}>{state.paused?"Resume download":"Pause download"}</button>}
  </div>}
  {!enabled?<p className="text-sm text-slate-300">Release tools aren’t enabled here yet.</p>:<form onSubmit={stage} className="grid gap-3 sm:grid-cols-2">
   <label className="sm:col-span-2">Signed release APK<input name="apk" type="file" required accept=".apk,application/vnd.android.package-archive" disabled={busy} className={input}/></label>
   <label>Version<input required name="version" placeholder="1.2.0" maxLength={40} disabled={busy} className={input}/></label>
   <label>Build number<input required name="build" type="number" min={(state?.current.build??0)+1} max={2100000000} disabled={busy} className={input}/></label>
   <label className="sm:col-span-2">Release notes<textarea name="notes" rows={3} maxLength={480} disabled={busy} className={input}/></label>
   <label className="sm:col-span-2">Make update required after this many days (optional)<input name="days" type="number" min={3} max={90} placeholder="Leave blank to keep it optional" disabled={busy} className={input}/></label>
   <button className={button} disabled={busy}>Stage APK privately</button>
  </form>}
  {!!ticket&&<div className="space-y-2">
   <label className="flex items-start gap-2"><input className="mt-1" type="checkbox" checked={attest} disabled={busy} onChange={e=>setAttest(e.target.checked)}/><span>I checked this APK is signed with the existing UniBix release key and the package, build and version are correct.</span></label>
   <button type="button" disabled={busy||!attest} className={button} onClick={publish}>Publish for everyone</button>
  </div>}
  {busy&&<p role="status">Working…</p>}
  {msg&&<p role="status">{msg}</p>}
 </section>
}
