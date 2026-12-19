"use client"
import {useState} from "react"
import Link from "next/link"
import {EmailGateModal} from "@/components/email-gate-modal"
import {Board,type RequestBoard} from "./board"
const request:RequestBoard=async(input,signal)=>{
 const r=await fetch("/api/unibix/study-partners",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(input),signal})
 if(!r.ok)throw Object.assign(new Error(),{status:r.status})
 return r.json()
}
export function PartnerPage(){
 const [login,show]=useState(false),[generation,bump]=useState(0)
 return <main className="min-h-screen bg-slate-950 text-slate-50"><div className="mx-auto max-w-2xl space-y-6 px-4 py-8">
  <Link className="inline-block text-sm text-cyan-300" href="/study-resources">← Study library</Link>
  <Board key={generation} request={request} signIn={()=>show(true)} open={(course,learn)=>location.assign((learn?"/study-resources":"/exam-practice")+"?course="+encodeURIComponent(course))}/>
  {login&&<EmailGateModal onComplete={()=>{show(false);bump(g=>g+1)}}/>}
 </div></main>
}
