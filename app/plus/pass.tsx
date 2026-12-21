"use client"
import {useEffect,useState} from "react"
type PassData={trialDays?:number;hasVisits?:boolean;level:string;expires?:string;price:number;months:number;sales:boolean;founding:boolean;sets:number|null;ai:number|null;chapters:number|null;departments:boolean;rentals:boolean;session?:{device:string;last_seen:string};payments:Array<{ref:string;kind:string;status:string;amount:number;created_at:string;expires?:string}>}
type Visits={visits:Array<{id:string;listing:string;confirmed_at:string;status:string;mode:string;quoted_ngn:number;inspection_note:string;hold_until:string;request?:string;code?:string;accommodations:{name:string}}> ;messages:Array<{visit:string;message:string;staff:boolean}>}
const card="rounded-3xl border border-slate-700 bg-slate-900 p-5 sm:p-7 space-y-4"
const button="inline-flex min-h-12 items-center justify-center rounded-2xl bg-cyan-300 px-5 py-3 font-bold text-slate-950 transition hover:bg-cyan-100 disabled:opacity-50 motion-safe:active:scale-95"
const control="w-full min-h-12 rounded-xl bg-slate-950 p-3 border border-slate-600"
const money=(v:number)=>"₦"+v.toLocaleString("en-NG")
const date=(v:string)=>new Date(v).toLocaleString("en-GB",{timeZone:"Africa/Lagos",dateStyle:"medium",timeStyle:"short"})+" WAT"
export async function api(op:string,body:object={}){
 const result=await fetch("/api/plus",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({op,...body}),signal:AbortSignal.timeout(18000)})
 if(result.status===401)throw Error("login")
 if(!result.ok)throw Error("retry")
 return result.json()
}
export function Allowance(){
 const [data,set]=useState<PassData>()
 useEffect(()=>{void api("access").then(set).catch(()=>{})},[])
 if(!data)return null
 return <a href="/plus" className="my-4 inline-block rounded-2xl border border-cyan-400/30 bg-cyan-400/10 p-3 text-sm text-cyan-100">
 {data.sets===null?"UniBix Plus · Complimentary preview":data.sets===0?"No new sets left. Review previous results or return tomorrow.":data.sets+" new sets left today · Resumes are free"} · View pass →</a>
}
export function Pass(){
 const [data,set]=useState<PassData>(),[note,say]=useState(""),[busy,wait]=useState(false)
 const [group,invite]=useState<{department:string;joined?:number;seats?:number}>()
 const [rent,setRent]=useState<Visits>()
 const [listing,choose]=useState("")
 const [signIn,setSignIn]=useState(false)
 async function run(op="access",args:Record<string,unknown>={}){
   if(busy)return
   wait(true);say("")
   try{
     const query=new URLSearchParams(location.search)
     const id=query.get("group")
     let message=""
     if(op==="checkout"){
       const {url}=await api(op,args)
       if(new URL(url).origin!=="https://checkout.korapay.com")throw Error()
       location.assign(url);return
     }
     if(op==="verify")message=(await api(op,args)).paid?"Payment confirmed. Your pass is active.":"Payment pending. Check again before paying twice."
     if(op==="join")message=(await api(op,{group:id})).sponsored?"Your sponsored pass is active.":"You joined the department. No sponsored seat was allocated."
     if(["step","visit","message","request-code"].includes(op)){await api(op,args);message="Saved. Your enquiry is updated."}
     const access:PassData=await api("access")
     set(access);setSignIn(false)
     if(access.departments&&id)invite(await api("department",{group:id}))
     if(access.rentals||access.hasVisits||query.get("view")==="rentals"){setRent(await api("visits"));choose(query.get("listing")||"")}
     else setRent(undefined)
     if(query.get("view")==="rentals"||query.has("listing"))requestAnimationFrame(()=>document.getElementById("rentals")?.scrollIntoView())
     say(message)
   }catch(e){
     if(e instanceof Error&&e.message==="login")setSignIn(true)
     else say("Couldn’t confirm the update. Check your connection and refresh before trying again.")
   }finally{wait(false)}
 }
 useEffect(()=>{
   const ref=new URLSearchParams(location.search).get("payment")
   void (ref?run("verify",{ref}):run())
 },[])
 if(signIn)return <section className={card}><h1 className="text-2xl font-bold">Open your UniBix account</h1><p>Sign in with your verified student email. If you paid from the app, return there and refresh your pass.</p><a className={button} href={"/uni/account?from=plus&return="+encodeURIComponent(location.search)}>Sign in</a></section>
 return <>
 <div className="flex items-center justify-between"><h1 className="text-3xl font-bold tracking-tight">UniBix Plus</h1><button className="min-h-11 px-3 text-cyan-200" disabled={busy} onClick={()=>run()}>{busy?"Checking…":"Refresh"}</button></div>
 {note&&<p role="status" className="rounded-xl bg-slate-800 p-4">{note}</p>}
 {data&&<>
 <section className="space-y-5 rounded-3xl border border-cyan-500/40 bg-gradient-to-br from-teal-900 to-slate-950 p-6">
 <p className="text-sm font-bold uppercase tracking-widest text-cyan-200">FUOYE · {data.level==="Trial"?data.trialDays+"-day Plus trial":data.level}</p>
 <h2 className="text-2xl font-bold">{data.level==="Preview"?"Complimentary access":data.expires?"Active until "+date(data.expires):"Your daily allowance"}</h2>
 <div className="grid grid-cols-2 gap-3">{[["New CBT sets",data.sets??"Open"],["AI credits",data.ai??"Standard limit"]].map(([label,v])=><div key={label} className="rounded-2xl bg-black/25 p-4"><strong className="text-xl">{v}</strong><p className="text-sm text-slate-200">{label}</p></div>)}</div>
 <p className="text-sm">Allowances reset at midnight WAT. Finish active exams and review results anytime. {data.chapters?data.chapters+" chapters per guide.":"Full online study guides."}</p>
 {data.session&&<p>Active session · {data.session.device} · {date(data.session.last_seen)}</p>}
 {!data.sales&&<div className="space-y-4">
 <p>No card needed. Your preview won’t renew or start a paid plan. Existing AI limits still apply.</p>
 <div className="grid gap-3 sm:grid-cols-2">
 <a className={button} href="/exam-practice">Practise CBT →</a>
 <a className="rounded-2xl border border-cyan-300/40 p-3 text-center font-semibold text-cyan-100" href="/study-resources">Browse study guides</a>
 </div></div>}
 </section>
 {group&&<section className={card}><h2 className="text-xl font-bold">{group.department}</h2><p>Joining is optional. Your representative sees participation totals only. Sponsored seats are limited.</p>
 {group.joined!==undefined?<p>{group.joined} joined · {group.seats} sponsored seats</p>:<button disabled={busy} className={button} onClick={()=>run("join")}>Join department</button>}</section>}
 {data.payments.some(t=>t.status==="pending")&&<a className="block rounded-xl bg-amber-200/10 p-4 text-amber-200" href="#payments">Unconfirmed checkout · Check your payment before paying again →</a>}
 {data.sales&&<section className={card}><h2 className="text-xl font-bold">{data.founding?"Founding student offer":"Semester pass"}</h2><p>{money(data.price)} for {data.months} months. One payment. No automatic renewal. New access follows any remaining paid pass.</p>
 <button className={button} disabled={busy} onClick={()=>run("checkout",{price:data.price,months:data.months})}>Continue to KoraPay · {money(data.price)}</button></section>}
 {rent&&<section id="rentals" className={card}><h2 className="text-xl font-bold">Yearly accommodation</h2>
 <p>Tobix checks the property with the agent. Availability alone does not reserve a room. Do not send money through chat.</p>
 {!data.rentals&&<p className="text-amber-200">New enquiries are paused. Your history is still available.</p>}
 {data.rentals&&listing&&!rent.visits.some(v=>v.listing===listing&&!["closed","expired","unavailable"].includes(v.status)&&!(v.status==="held"&&Date.parse(v.hold_until)<=Date.now()))&&<form className="space-y-3" onSubmit={e=>{e.preventDefault();void run("visit",{listing,mode:new FormData(e.currentTarget).get("mode")})}}>
 <label>Who will inspect the property?<select name="mode" className={control}><option value="student">I’ll visit</option><option value="representative">My representative</option><option value="video">Tobix video call</option></select></label>
 <button className={button} disabled={busy}>Open private enquiry</button></form>}
 {!rent.visits.length&&!listing&&<a className="block py-3 text-cyan-200" href="/accommodation">No enquiries yet · Explore hostels →</a>}
 {rent.visits.map(v=><article className="space-y-3 border-t border-slate-600 pt-4" key={v.id}>
 <h3 className="text-lg font-semibold">{v.accommodations?.name} · {v.mode}</h3>
 <p className="text-cyan-200">{v.status==="held"?(Date.parse(v.hold_until)>Date.now()?"Held until "+date(v.hold_until):"Hold expired"):v.status}</p>
 <p>{({enquiry:"Ask Tobix to check the room before travelling.",checking:"Tobix is checking with the agent. No room has been reserved.",available:"Request an inspection if you can rent within 48 hours.",inspection:"Arrange a visit or video call with Tobix in the chat.",inspected:"Review the notes and yearly rent before approving.",approved:"Tobix will confirm whether the agent can hold this room."} as Record<string,string>)[v.status]}</p>
 {v.code?<a className={button} href={"/booking/"+encodeURIComponent(v.code)}>Review charges and payment</a>:v.request?<p>Staff review · {v.request}</p>:data.rentals&&v.status==="held"&&Date.parse(v.hold_until)>Date.now()&&<button className={button} disabled={busy} onClick={()=>run("request-code",{visit:v.id,price:v.quoted_ngn})}>Request rental approval</button>}
 {v.inspection_note&&<p>Annual rent before fees · {v.inspection_note} · {money(v.quoted_ngn)}</p>}
 {rent.messages.filter(m=>m.visit===v.id).map((m,i)=><div key={i} className={"max-w-[90%] break-words rounded-xl p-3 "+(m.staff?"bg-slate-800":"ml-auto bg-teal-900")}>{m.staff?"Tobix":"You"} · {m.message}</div>)}
 {data.rentals&&<> <form className="flex flex-wrap gap-2" onSubmit={e=>{e.preventDefault();const field=e.currentTarget;void run("message",{visit:v.id,message:new FormData(field).get("message")})}}>
 <input name="message" className={control} required aria-label="Message Tobix" maxLength={1200} placeholder="Ask Tobix about this property"/><button disabled={busy} className={button}>Send</button></form>
 {v.status==="enquiry"&&<button className={button} disabled={busy} onClick={()=>run("step",{visit:v.id,next:"checking"})}>Check availability</button>}
 {v.status==="available"&&Date.parse(v.confirmed_at)+48*3600000<=Date.now()?<p>Availability needs a fresh check. Ask Tobix for an update in the chat.</p>:v.status==="available"&&<button className={button} disabled={busy} onClick={()=>{if(confirm("Are you ready to rent within 48 hours? Tobix will arrange your inspection. This is not a reservation."))void run("step",{visit:v.id,next:"inspection"})}}>Proceed with rental</button>}
 {v.status==="inspected"&&<button className={button} disabled={busy} onClick={()=>run("step",{visit:v.id,next:"approved",price:v.quoted_ngn})}>Approve inspection and {money(v.quoted_ngn)} quote</button>}
 </>} </article>)}</section>}
 {!!data.payments.length&&<section id="payments" className={card}><h2 className="text-xl font-bold">Payment history</h2>
 {data.payments.map(t=><div key={t.ref} className="break-words border-t border-slate-700 pt-3"><p>{t.kind} · {money(t.amount)} · {t.status}</p>
 <small>{date(t.created_at)} · {t.ref}</small>
 {t.status==="pending"&&<button className="block py-3 text-cyan-200" disabled={busy} onClick={()=>run("verify",{ref:t.ref})}>Check payment</button>}
 {t.status==="paid"&&<p>Access through {t.expires&&date(t.expires)}</p>}</div>)}</section>}
 </>}
 </>
}
