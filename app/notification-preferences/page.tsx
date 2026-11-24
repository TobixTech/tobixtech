"use client"
import {useCallback,useEffect,useState} from "react"
import {BookOpen,Check,Home,Mail,Megaphone,MessageCircle,ShieldCheck} from "lucide-react"
import {EmailGateModal} from "@/components/email-gate-modal"

type Prefs={opted_in:boolean;cbt_updates:boolean;community_updates:boolean;accommodation_updates:boolean}
const initial:Prefs={opted_in:false,cbt_updates:false,community_updates:false,accommodation_updates:false}
const entries=[
 {key:"cbt_updates" as const,title:"📚 CBT & revision",note:"Exam results and reminders for questions you need to revisit",icon:BookOpen},
 {key:"accommodation_updates" as const,title:"🏠 Accommodation",note:"Availability updates about student housing",icon:Home},
 {key:"community_updates" as const,title:"💬 Community",note:"Optional updates from TobixFuoye student discussions",icon:MessageCircle},
 {key:"opted_in" as const,title:"💌 Announcements",note:"News, student opportunities and occasional promotions",icon:Megaphone}
]
export default function NotificationPreferencesPage(){
 const [prefs,setPrefs]=useState<Prefs>(initial)
 const [loading,setLoading]=useState(true)
 const [saving,setSaving]=useState(false)
 const [requiresAuth,setRequiresAuth]=useState(false)
 const [notice,setNotice]=useState("")
 const [error,setError]=useState("")
 const load=useCallback(async()=>{
  setLoading(true);setError("")
  try{
   const r=await fetch("/api/email/preferences",{cache:"no-store"})
   if(r.status===401){setRequiresAuth(true);return}
   const payload=await r.json()
   if(!r.ok)throw new Error(payload.error||"Unable to load preferences")
   setPrefs({...initial,...payload.preferences});setRequiresAuth(false)
  }catch(e){setError(e instanceof Error?e.message:"Unable to load settings")}
  finally{setLoading(false)}
 },[])
 useEffect(()=>{void load()},[load])
 async function save(){
  setSaving(true);setError("");setNotice("")
  try{
   const r=await fetch("/api/email/preferences",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(prefs)})
   const data=await r.json()
   if(!r.ok)throw new Error(data.error||"Could not save preferences")
   setNotice("Your email preferences are saved.")
  }catch(e){setError(e instanceof Error?e.message:"Could not update preferences")}
  finally{setSaving(false)}
 }
 return <main className="min-h-screen bg-[#07111f] px-4 py-10 text-white">
  <div className="mx-auto max-w-xl space-y-5">
   <div className="flex items-center gap-3"><div className="rounded-2xl bg-cyan-400/15 p-3"><Mail size={24} className="text-cyan-300"/></div>
   <div><p className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">TobixFuoye</p>
   <h1 className="text-2xl font-extrabold">Email preferences</h1></div></div>
   <p className="text-sm leading-6 text-slate-400">Choose which optional emails you receive. All switches start off until you opt in. Essential booking and security messages are separate.</p>
   {requiresAuth&&<EmailGateModal context="general" onComplete={()=>void load()}/>}
   {loading?<p className="py-12 text-sm text-slate-400">Loading preferences…</p>:!requiresAuth&&<>
    <section className="space-y-3">{entries.map(item=><label key={item.key} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-700 bg-slate-900/75 p-4">
     <item.icon size={20} className="mt-0.5 shrink-0 text-cyan-300"/>
     <span className="min-w-0 flex-1"><strong className="text-sm">{item.title}</strong><span className="mt-1 block text-xs leading-5 text-slate-400">{item.note}</span></span>
     <input type="checkbox" checked={prefs[item.key]} onChange={e=>setPrefs(current=>({...current,[item.key]:e.target.checked}))}
      className="mt-1 h-4 w-4 accent-cyan-400"/>
    </label>)}</section>
    {notice&&<p role="status" className="text-sm text-emerald-300">{notice}</p>}
    {error&&<p role="alert" className="text-sm text-rose-300">{error}</p>}
    <button type="button" disabled={saving} onClick={()=>void save()} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-bold text-slate-950 disabled:opacity-40"><Check size={17}/>{saving?"Saving…":"Save my preferences"}</button>
    <div className="flex items-start gap-2 rounded-xl border border-cyan-400/20 p-3 text-xs text-slate-400"><ShieldCheck size={16} className="shrink-0 text-cyan-300"/>Changes affect future optional sends. You can unsubscribe using the link in any optional email.</div>
   </>}
  </div>
 </main>
}
