"use client"
import {useSearchParams} from "next/navigation"
import {EmailGateModal} from "@/components/email-gate-modal"
export function StudentLogin({profile,verifiedEmail}:{verifiedEmail?:string;profile:{name:string|null,email:string,whatsapp:string|null}|null}){
  const edit=useSearchParams().get("edit")==="1"
  return <>
    <EmailGateModal campusAccount verifiedEmail={verifiedEmail} profileToEdit={edit?profile??undefined:undefined} onComplete={()=>{const q=new URLSearchParams(location.search)
      if(q.get("from")==="plus"){location.replace("/plus?"+new URLSearchParams(q.get("return")||"").toString());return}
      window.location.replace(new URLSearchParams(window.location.search).get("from")==="attempts"?"/uni#attempts":"/uni#me")}}/>
    <a href="/uni#me" className="fixed left-4 top-[max(12px,env(safe-area-inset-top))] z-[99999] rounded-full bg-slate-900 px-4 py-2 text-sm text-white">← Back to Me</a>
  </>
}
