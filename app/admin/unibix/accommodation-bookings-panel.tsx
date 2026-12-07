"use client"

import {useCallback,useEffect,useState} from "react"

type RequestRow={id:string;ownerId:string;student:string;title:string;rent:number;requestedAt:string}
const endpoint="/api/admin/unibix/accommodation-bookings"
const naira=new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0,minimumFractionDigits:0})

export function AccommodationBookingsPanel(){
  const [items,setItems]=useState<RequestRow[]>([])
  const [intake,setIntake]=useState(false)
  const [allowIssue,setAllowIssue]=useState(false)
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState("")
  const [picked,setPicked]=useState<RequestRow|null>(null)
  const [proof,setProof]=useState("")
  const [verified,setVerified]=useState(false)

  const load=useCallback(async()=>{
    setBusy(true)
    try{
      const r=await fetch(endpoint,{cache:"no-store"})
      if(!r.ok)throw Error("unavailable")
      const p=await r.json()
      setItems(Array.isArray(p.items)?p.items:[])
      setIntake(p.intakeEnabled===true)
      setAllowIssue(p.issuanceEnabled===true)
    }catch{setNotice("Booking requests couldn’t be loaded.")}
    finally{setBusy(false)}
  },[])
  useEffect(()=>{void load()},[load])
  const decide=async(decision:"issue"|"decline")=>{
    if(!picked||busy||(decision==="issue"&&(!allowIssue||!verified||!/^TBX-VERIFY-[A-Z0-9]{8,40}$/.test(proof))))return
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
      await load()
    }catch{setNotice("No decision confirmed. Refresh the request and check the current details before retrying.")}
    finally{setBusy(false)}
  }
  return <section className="space-y-4 rounded-2xl border border-slate-700 p-5">
    <h2 className="text-lg font-bold">UniBix accommodation requests</h2>
    <p>Only issue a solo booking after the approved private identity verification and availability review. Don’t paste identity photos, documents or personal details into this panel.</p>
    {!intake?<p>Request intake is off.</p>:null}
    {intake&&!allowIssue?<p>Issuing bookings is off until the verification process is approved.</p>:null}
    <button type="button" className="rounded border px-3 py-2" disabled={busy} onClick={()=>void load()}>Refresh</button>
    {notice?<p role="status">{notice}</p>:null}
    {intake&&!busy&&items.length===0?<p>No pending requests.</p>:null}
    <ul className="space-y-2">{items.map(x=><li key={x.id}>
      <button type="button" className="rounded border px-3 py-2 text-left" onClick={()=>{setPicked(x);setProof("");setVerified(false)}}>
        {x.title} · {x.student} · {naira.format(x.rent)} before fees
      </button>
    </li>)}</ul>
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
