"use client"

import {useCallback,useEffect,useState} from "react"

type RequestRow={id:string;ownerId:string;student:string;title:string;rent:number;requestedAt:string}
const endpoint="/api/admin/unibix/accommodation-bookings"
const naira=new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0,minimumFractionDigits:0})

export function AccommodationBookingsPanel(){
  const [items,setItems]=useState<RequestRow[]>([])
  const [intake,setIntake]=useState(false)
  const [studentVisible,setStudentVisible]=useState(false)
  const [allowIssue,setAllowIssue]=useState(false)
  const [busy,setBusy]=useState(false)
  const [queueState,setQueueState]=useState<"loading"|"loaded"|"error">("loading")
  const [page,setPage]=useState(0)
  const [hasMore,setHasMore]=useState(false)
  const [notice,setNotice]=useState("")
  const [picked,setPicked]=useState<RequestRow|null>(null)
  const [proof,setProof]=useState("")
  const [verified,setVerified]=useState(false)

  const load=useCallback(async(nextPage:number)=>{
    setBusy(true);setQueueState("loading")
    setPicked(null);setProof("");setVerified(false)
    try{
      const r=await fetch(endpoint+"?page="+nextPage,{cache:"no-store"})
      if(!r.ok)throw Error("unavailable")
      const p=await r.json()
      if(!Array.isArray(p.items))throw Error("invalid queue")
      setItems(p.items);setHasMore(p.hasMore===true);setPage(nextPage)
      setQueueState("loaded")
      setIntake(p.intakeEnabled===true);setStudentVisible(p.studentVisible===true)
      setAllowIssue(p.issuanceEnabled===true)
    }catch{setQueueState("error")}
    finally{setBusy(false)}
  },[])
  useEffect(()=>{void load(0)},[load])
  const decide=async(decision:"issue"|"decline")=>{
    if(!picked||busy||(decision==="issue"&&(!allowIssue||!verified||!/^TBX-VERIFY-[A-Z0-9]{8,40}$/.test(proof))))return
    if(decision==="decline"&&!window.confirm("Decline this booking request?"))return
    setBusy(true);setNotice("")
    try{
      const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        requestId:picked.id,decision,confirm:true,
        ...(decision==="issue"?{expectedTitle:picked.title,expectedRent:picked.rent,staffVerified:verified,verificationCase:proof}:{}),
      })})
      if(!r.ok)throw Error("unavailable")
      const p=await r.json()
      setNotice(p.state==="issued"?"Verified booking issued. No payment was taken.":"Request declined.")
      setPicked(null);setProof("");setVerified(false)
      await load(0)
    }catch{setNotice("No decision confirmed. Refresh the request and check the current details before retrying.")}
    finally{setBusy(false)}
  }
  async function updateIntake(){
    if(busy)return
    if(!intake&&!window.confirm("Accept new verified solo booking requests when Accommodations is available to students?"))return
    setBusy(true);setNotice("")
    try{
      const response=await fetch(endpoint,{method:"PATCH",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({acceptingRequests:!intake})})
      const body=await response.json()
      if(!response.ok||typeof body.intakeEnabled!=="boolean")throw Error("unconfirmed")
      setIntake(body.intakeEnabled)
      setNotice(body.intakeEnabled?"Booking intake enabled.":"New booking requests paused.")
    }catch{setNotice("Couldn’t confirm the intake setting. Refresh to check its status.")}
    finally{setBusy(false)}
  }
  return <section className="space-y-4 rounded-2xl border border-slate-700 p-5">
    <h2 className="text-lg font-bold">UniBix accommodation requests</h2>
    <p>Only issue a solo booking after the approved private identity verification and availability review. Don’t paste identity photos, documents or personal details into this panel.</p>
    {queueState==="loading"&&<p role="status">Loading booking requests…</p>}
    {queueState==="error"&&<p role="alert">Booking requests couldn’t be loaded. Use Refresh to try again.</p>}
    {queueState==="loaded"&&<div className="space-y-3 rounded-xl border border-slate-700 bg-slate-900 p-4">
      <p>{studentVisible?"Accommodations is available in UniBix.":"Accommodations is paused in UniBix."}</p>
      <div className="flex flex-wrap items-center gap-3">
        <span>{intake?"Booking intake enabled":"New booking requests paused"}</span>
        <button type="button" role="switch" aria-label="Accept new booking requests" aria-checked={intake} disabled={busy}
          className="min-h-11 rounded-xl border border-cyan-500/50 px-3 font-semibold" onClick={()=>void updateIntake()}>
          {intake?"Pause intake":"Enable intake"}
        </button>
      </div>
      {!allowIssue&&<p className="text-sm text-slate-300">Issuing bookings is off until the private verification process is approved.</p>}
    </div>}
    <button type="button" className="rounded border px-3 py-2" disabled={busy} onClick={()=>void load(page)}>Refresh</button>
    {notice?<p role="status">{notice}</p>:null}
    {queueState==="loaded"&&!busy&&items.length===0?<p>No pending requests.</p>:null}
    {queueState==="loaded"&&<ul className="space-y-2">{items.map(x=><li key={x.id}>
      <button type="button" className="rounded border px-3 py-2 text-left" disabled={busy} onClick={()=>{setPicked(x);setProof("");setVerified(false)}}>
        {x.title} · {x.student} · {naira.format(x.rent)} before fees
      </button>
    </li>)}</ul>}
    {queueState==="loaded"&&(page>0||hasMore)&&<nav aria-label="Booking request pages" className="flex flex-wrap items-center gap-2">
      <button type="button" className="rounded border px-3 py-2" disabled={busy||page===0} onClick={()=>void load(page-1)}>Previous</button>
      <span>Page {page+1}</span>
      <button type="button" className="rounded border px-3 py-2" disabled={busy||!hasMore} onClick={()=>void load(page+1)}>Next</button>
    </nav>}
    {picked?<div className="space-y-3 border-t border-slate-700 pt-3">
      <h3 className="font-semibold">Review {picked.student}’s request</h3>
      <p>{picked.title} · {naira.format(picked.rent)} annual rent before fees</p>
      <p className="break-all text-sm">Request ID: {picked.id} · Verified account ID: {picked.ownerId}</p>
      {allowIssue?<><label className="block">Private verification case reference
        <input value={proof} onChange={e=>setProof(e.target.value)} maxLength={51} placeholder="TBX-VERIFY-…" className="ml-2 rounded border px-2 py-1 text-black"/>
      </label>
      <label className="block"><input type="checkbox" checked={verified} onChange={e=>setVerified(e.target.checked)}/> I completed the approved private identity check and confirmed the listing and rent.</label>
      <button type="button" className="mr-3 rounded border px-3 py-2" disabled={busy||!verified||!/^TBX-VERIFY-[A-Z0-9]{8,40}$/.test(proof)} onClick={()=>void decide("issue")}>Issue verified solo booking</button></>:null}
      <button type="button" className="rounded border px-3 py-2" disabled={busy} onClick={()=>void decide("decline")}>Decline request</button>
    </div>:null}
  </section>
}
