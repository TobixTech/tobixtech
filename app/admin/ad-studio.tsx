"use client"

import {useCallback,useEffect,useMemo,useState} from "react"
import {ArrowRight,BarChart3,Check,ChevronLeft,ImagePlus,Layers3,Loader2,Megaphone,MonitorSmartphone,PauseCircle,PlayCircle,Plus,RefreshCw,ShieldCheck,Trash2,Wallet,X} from "lucide-react"
import {uploadToMediaStorage} from "@/lib/media/client"
import {AdCreative} from "@/components/ads/ad-creative"
import {SLOT_INFO,type AdCampaign,type AdSlotSettings,type AdSource,type DeliveryMode,type SlotKey} from "@/lib/ads/studio"
import type {AdVariant,AdTarget} from "@/lib/ads/ad-policy"

type FullCampaign=AdCampaign&{is_active:boolean;page_target:AdTarget;starts_at:string|null;ends_at:string|null;created_at:string}
type Stats={impressions:number;clicks:number;dismissals:number}
type SponsorInquiry={id:string;business_name:string;contact_name:string;email:string;whatsapp:string|null;interested_placement:string;budget_band:string;message:string;status:"new"|"contacted"|"approved"|"closed";created_at:string}
type Studio={
 campaigns:FullCampaign[];slots:AdSlotSettings[];inquiries:SponsorInquiry[];
 runtime:{interstitial_enabled:boolean;interstitial_auto_close_seconds:number};
 network:{provider:"adsense";publisher_id:string|null;enabled:boolean};
 adsterra:{provider:"adsterra";enabled:boolean};
 analytics:{overall:Stats;byCampaign:Record<string,Stats>;days:number}
}
type Page="campaigns"|"placements"|"networks"|"analytics"|"inquiries"
type Draft={
 id?:string;advertiser_kind:AdSource;advertiser_name:string;booked_amount_ngn:string;slot_key:SlotKey|null;
 title:string;subtitle:string;cta_text:string;cta_link:string;image_url:string;badge_text:string;
 variant:AdVariant;page_target:AdTarget;priority:number;is_active:boolean;starts_at:string;ends_at:string
}
const blank:Draft={advertiser_kind:"house",advertiser_name:"",booked_amount_ngn:"",slot_key:null,
 title:"",subtitle:"",cta_text:"Learn more",cta_link:"",image_url:"",badge_text:"",
 variant:"card",page_target:"all",priority:5,is_active:false,starts_at:"",ends_at:""}
const variantLabels:Record<AdVariant,string>={
 card:"Sponsored card",banner:"Slim banner",short:"Short recommendation",
 large:"Featured promotion",floating:"Floating corner",interstitial:"Welcome pop-up"
}
const targets:{id:AdTarget;label:string}[]=[
 {id:"all",label:"All eligible public pages"},{id:"home",label:"Homepage"},{id:"accommodation",label:"Accommodation"},
 {id:"study",label:"Study & Exam catalog"},{id:"talk",label:"Community feed"},
 {id:"talk_post",label:"Community articles"},{id:"courses",label:"Courses"},
 {id:"admission",label:"Admissions"},{id:"jamb",label:"JAMB guide"}
]
const input="mt-1.5 w-full min-w-0 rounded-xl border border-slate-600/80 bg-[#071827] px-3 py-2.5 text-base text-white placeholder:text-slate-500 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 sm:text-sm"
const btn="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:text-cyan-100 disabled:opacity-40"
const selectTab=(selected:boolean)=>`inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-xl px-3 text-xs font-bold transition sm:text-sm ${selected?"bg-cyan-300 text-slate-950":"border border-slate-700 bg-slate-900 text-slate-300 hover:text-white"}`
function fmtN(n:number){return new Intl.NumberFormat("en-NG").format(n)}
function fmtMoney(n:number){return "₦"+new Intl.NumberFormat("en-NG",{maximumFractionDigits:0}).format(n)}
function fromCampaign(c:FullCampaign):Draft{return{
 id:c.id,advertiser_kind:c.advertiser_kind==="direct"?"direct":"house",advertiser_name:c.advertiser_name||"",slot_key:c.slot_key||null,
 booked_amount_ngn:c.booked_amount_ngn===null||c.booked_amount_ngn===undefined?"":String(c.booked_amount_ngn),
 title:c.title,subtitle:c.subtitle||"",cta_text:c.cta_text,cta_link:c.cta_link,image_url:c.image_url||"",badge_text:c.badge_text||"",
 variant:c.variant,page_target:c.page_target||"all",priority:c.priority,is_active:c.is_active,
 starts_at:c.starts_at?c.starts_at.slice(0,16):"",ends_at:c.ends_at?c.ends_at.slice(0,16):""
}}
function toApi(d:Draft){
 return{
 ...d,advertiser_name:d.advertiser_kind==="direct"?d.advertiser_name:null,
 booked_amount_ngn:d.advertiser_kind==="direct"&&d.booked_amount_ngn!==""?Number(d.booked_amount_ngn):null,
 subtitle:d.subtitle,badge_text:d.badge_text,image_url:d.image_url||null,
 starts_at:d.starts_at?new Date(d.starts_at).toISOString():null,
 ends_at:d.ends_at?new Date(d.ends_at).toISOString():null,
 placement:d.variant==="interstitial"?"interstitial":d.variant==="card"?"after_two_cards":"inline",
 frequency:0,max_impressions_per_session:d.variant==="interstitial"?1:3,
 interstitial_delay_seconds:0
 }
}
function Field({title,children}:{title:string;children:React.ReactNode}){return <label className="block min-w-0 text-xs font-semibold text-slate-300">{title}{children}</label>}
function Step({number,children,active}:{number:number;children:React.ReactNode;active:boolean}){return <div className={`flex min-w-0 items-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold ${active?"bg-cyan-400/15 text-cyan-200":"text-slate-500"}`}><span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${active?"bg-cyan-300 text-slate-950":"bg-slate-800"}`}>{number}</span><span className="truncate">{children}</span></div>}

export function AdStudio(){
 const [data,setData]=useState<Studio|null>(null)
 const [page,setPage]=useState<Page>("campaigns")
 const [draft,setDraft]=useState<Draft|null>(null)
 const [step,setStep]=useState(1)
 const [working,setWorking]=useState(false)
 const [uploading,setUploading]=useState(false)
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState("")
 const [message,setMessage]=useState("")
 const [search,setSearch]=useState("")
 const [preview,setPreview]=useState<FullCampaign|null>(null)
 const [slotEdits,setSlotEdits]=useState<Record<string,AdSlotSettings>>({})
 const [networkForm,setNetworkForm]=useState({publisher_id:"",enabled:false})
 const [runtimeForm,setRuntimeForm]=useState({interstitial_enabled:true,interstitial_auto_close_seconds:12})
 const load=useCallback(async()=>{
  setLoading(true);setError("")
  try{
   const r=await fetch("/api/admin/ad-studio",{cache:"no-store"})
   const body=await r.json()
   if(!r.ok)throw new Error(body.error||"Could not load ads")
   setData(body)
   setSlotEdits(Object.fromEntries((body.slots||[]).map((s:AdSlotSettings)=>[s.slot_key,s])))
   setNetworkForm({publisher_id:body.network.publisher_id||"",enabled:body.network.enabled})
   setRuntimeForm(body.runtime||{interstitial_enabled:true,interstitial_auto_close_seconds:12})
  }catch(e){setError(e instanceof Error?e.message:"Ad Studio could not load")}
  finally{setLoading(false)}
 },[])
 useEffect(()=>{void load()},[load])
 const filtered=useMemo(()=>data?.campaigns.filter(c=>
  (c.title+" "+c.advertiser_name).toLowerCase().includes(search.toLowerCase()))||[],[data,search])
 const active=data?.campaigns.filter(c=>c.is_active).length||0
 const direct=data?.campaigns.filter(c=>c.advertiser_kind==="direct").length||0
 const a=data?.analytics.overall||{impressions:0,clicks:0,dismissals:0}
 function change<K extends keyof Draft>(key:K,value:Draft[K]){setDraft(d=>d?{...d,[key]:value}:d)}
 function start(c?:FullCampaign){setDraft(c?fromCampaign(c):{...blank});setStep(1);setError("");setMessage("");setPage("campaigns")}
 async function saveCampaign(){
  if(!draft||working)return
  setWorking(true);setError("");setMessage("")
  try{
   if(!draft.title.trim()||!draft.cta_link.trim())throw new Error("Headline and destination URL are required")
   if(draft.advertiser_kind==="direct"&&!draft.advertiser_name.trim())throw new Error("Enter the business or advertiser name")
   if(draft.starts_at && draft.ends_at && new Date(draft.starts_at)>=new Date(draft.ends_at))
    throw new Error("End date must be later than start date")
   const r=await fetch("/api/ads",{method:draft.id?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(toApi(draft))})
   const body=await r.json()
   if(!r.ok)throw new Error(body.error||"Unable to save campaign")
   setDraft(null);setMessage(draft.id?"Campaign updated.":"Campaign created, ready to activate when approved.")
   await load()
  }catch(e){setError(e instanceof Error?e.message:"Unable to save campaign")}
  finally{setWorking(false)}
 }
 async function toggleCampaign(c:FullCampaign){
  setWorking(true);setError("");setMessage("")
  try{
   const r=await fetch("/api/ads",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:c.id,is_active:!c.is_active})})
   const body=await r.json()
   if(!r.ok)throw new Error(body.error||"Could not change status")
   await load();setMessage(c.is_active?"Campaign paused.":"Campaign enabled.")
  }catch(e){setError(e instanceof Error?e.message:"Update failed")}finally{setWorking(false)}
 }
 async function deleteCampaign(c:FullCampaign){
  if(!confirm(`Permanently delete "${c.title}" and its reporting history? Consider pausing instead.`))return
  setWorking(true);setError("")
  try{
   const r=await fetch(`/api/ads?id=${encodeURIComponent(c.id)}`,{method:"DELETE"})
   if(!r.ok)throw new Error((await r.json()).error||"Could not delete")
   await load();setMessage("Campaign deleted.")
  }catch(e){setError(e instanceof Error?e.message:"Could not delete")}finally{setWorking(false)}
 }
 async function upload(file:File){
  setUploading(true);setError("")
  try{
   const result=await uploadToMediaStorage(file,"advert")
   change("image_url",result.url)
   setMessage(result.backupPending?"Image uploaded; secondary backup needs retry.":"Creative uploaded to R2 and B2.")
  }catch(e){setError(e instanceof Error?e.message:"Could not upload image")}finally{setUploading(false)}
 }
 async function savePlacement(slot:AdSlotSettings){
  setWorking(true);setError("");setMessage("")
  try{
   const r=await fetch("/api/admin/ad-studio",{method:"PATCH",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({section:"placement",slot_key:slot.slot_key,active:slot.active,delivery_mode:slot.delivery_mode,
      network_enabled:slot.network_enabled,network_slot_id:slot.network_slot_id,rotation_seconds:slot.rotation_seconds})})
   const body=await r.json();if(!r.ok)throw new Error(body.error||"Unable to save placement")
   setMessage(`${slot.label} saved.`);await load()
  }catch(e){setError(e instanceof Error?e.message:"Could not save placement")}finally{setWorking(false)}
 }
 async function saveRuntime(){
  setWorking(true);setError("");setMessage("")
  try{
   const response=await fetch("/api/admin/ad-studio",{method:"PATCH",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({section:"runtime",...runtimeForm})})
   const payload=await response.json()
   if(!response.ok)throw new Error(payload.error||"Could not save pop-up timing")
   setMessage("Pop-up timing saved.");await load()
  }catch(error){setError(error instanceof Error?error.message:"Could not save pop-up settings")}
  finally{setWorking(false)}
 }
 async function saveAdsterra(enabled:boolean){
  setWorking(true);setError("");setMessage("")
  try{
   const response=await fetch("/api/admin/ad-studio",{method:"PATCH",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({section:"adsterra",enabled})})
   const result=await response.json()
   if(!response.ok)throw new Error(result.error||"Unable to change Adsterra state")
   setMessage(enabled?"Adsterra enabled for selected placements.":"Adsterra paused.")
   await load()
  }catch(error){setError(error instanceof Error?error.message:"Adsterra update failed")}
  finally{setWorking(false)}
 }
 async function saveNetwork(){
  setWorking(true);setError("");setMessage("")
  try{
   const r=await fetch("/api/admin/ad-studio",{method:"PATCH",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({section:"network",provider:"adsense",publisher_id:networkForm.publisher_id,enabled:networkForm.enabled})})
   const body=await r.json();if(!r.ok)throw new Error(body.error||"Unable to save AdSense settings")
   setMessage("Network settings saved.");await load()
  }catch(e){setError(e instanceof Error?e.message:"Could not save network settings")}finally{setWorking(false)}
 }
 async function updateInquiry(item:SponsorInquiry,status:SponsorInquiry["status"]){
  setWorking(true);setError("");setMessage("")
  try{
   const r=await fetch("/api/admin/ad-studio",{method:"PATCH",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({section:"inquiry",id:item.id,status})})
   const body=await r.json()
   if(!r.ok)throw new Error(body.error||"Could not update enquiry")
   setMessage("Enquiry updated.");await load()
  }catch(e){setError(e instanceof Error?e.message:"Unable to update enquiry")}
  finally{setWorking(false)}
 }
 const newInquiries=data?.inquiries.filter(i=>i.status==="new").length||0
 const metrics=[{label:"Campaigns",value:fmtN(data?.campaigns.length||0),icon:Megaphone},
  {label:"Running",value:fmtN(active),icon:Check},{label:"Direct sponsors",value:fmtN(direct),icon:Wallet},
  {label:"Recorded views (30d)",value:fmtN(a.impressions),icon:BarChart3}]
 return <div className="min-w-0 space-y-5 text-white">
  <header className="flex flex-wrap items-start justify-between gap-3">
   <div><p className="text-[11px] font-bold uppercase tracking-[.15em] text-cyan-300">TobixFuoye · Monetization</p>
    <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">Ad Studio</h2>
    <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-400">Own promotions, paid sponsorships and approved external network slots. Every format has a defined location.</p></div>
   <button type="button" onClick={()=>void load()} className={btn} disabled={loading}><RefreshCw size={15}/>{loading?"Loading":"Refresh"}</button>
  </header>
  {error&&<p role="alert" className="rounded-xl border border-rose-500/35 bg-rose-950/40 p-3 text-sm text-rose-200">{error}</p>}
  {message&&<p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3 text-sm text-emerald-200">{message}</p>}
  {loading&&!data?<p className="rounded-2xl border border-dashed border-slate-700 p-8 text-center text-sm text-slate-400">Loading campaign studio...</p>:
  <>
   <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">{metrics.map(m=><div key={m.label} className="min-w-0 rounded-xl border border-slate-700 bg-[#0d1c2e] p-3 sm:rounded-2xl sm:p-4"><m.icon size={17} className="text-cyan-300"/><p className="mt-2 text-xl font-extrabold tabular-nums sm:text-2xl">{m.value}</p><p className="mt-1 text-[11px] text-slate-400">{m.label}</p></div>)}</div>
   <nav aria-label="Ad Studio sections" className="flex w-full gap-2 overflow-x-auto pb-1">
    {([{key:"campaigns",label:"Campaigns",icon:Megaphone},{key:"placements",label:"Placements",icon:Layers3},
       {key:"networks",label:"Networks & pop-up",icon:MonitorSmartphone},{key:"inquiries",label:`Enquiries${newInquiries?` (${newInquiries})`:""}`,icon:Wallet},{key:"analytics",label:"Performance",icon:BarChart3}] as const)
      .map(t=><button key={t.key} type="button" onClick={()=>{setPage(t.key);setDraft(null)}} className={selectTab(page===t.key)}><t.icon size={15}/>{t.label}</button>)}
   </nav>
   {page==="campaigns"&&<section className="space-y-4">
    {!draft?<><div className="flex flex-wrap items-center justify-between gap-3">
      <div><h3 className="text-base font-bold">Your campaigns</h3><p className="mt-1 text-xs text-slate-400">Use direct sponsors to charge businesses independently. No payment is collected automatically.</p></div>
      <button type="button" onClick={()=>start()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-200"><Plus size={17}/> New campaign</button>
     </div>
     <input className={input} placeholder="Search campaign or advertiser..." aria-label="Search campaigns" value={search} onChange={e=>setSearch(e.target.value)}/>
     <div className="space-y-2">{filtered.map(c=>{
      const row=data?.analytics.byCampaign[c.id]||{impressions:0,clicks:0,dismissals:0}
      return <article key={c.id} className="min-w-0 rounded-2xl border border-slate-700 bg-[#0c1e30] p-3 sm:p-4">
       <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${c.advertiser_kind==="direct"?"bg-amber-300/10 text-amber-200":"bg-cyan-300/10 text-cyan-200"}`}>{c.advertiser_kind==="direct"?"Paid sponsor":"Internal"}</span>
          <span className={`text-[11px] font-semibold ${c.is_active?"text-emerald-300":"text-slate-400"}`}>{c.is_active?"● Active":"○ Paused"}</span>
         </div><h4 className="mt-2 break-words text-sm font-bold text-white">{c.title}</h4>
         <p className="mt-1 text-xs text-slate-400">{c.advertiser_name||"TobixFuoye"} · {variantLabels[c.variant]} · {c.page_target||"all"} </p>
        </div>
        <div className="flex gap-3 text-center text-xs"><div><strong className="block text-base text-white">{fmtN(row.impressions)}</strong><span className="text-slate-400">Views</span></div><div><strong className="block text-base text-white">{fmtN(row.clicks)}</strong><span className="text-slate-400">Clicks</span></div></div>
       </div>
       <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-700/80 pt-3">
        <button type="button" className={btn} onClick={()=>start(c)}>Edit</button>
        <button type="button" className={btn} onClick={()=>setPreview(preview?.id===c.id?null:c)}>Preview</button>
        <button type="button" disabled={working} className={btn} onClick={()=>void toggleCampaign(c)}>{c.is_active?<PauseCircle size={15}/>:<PlayCircle size={15}/>} {c.is_active?"Pause":"Activate"}</button>
        <button type="button" disabled={working} aria-label={`Delete ${c.title}`} className={btn+" text-rose-300"} onClick={()=>void deleteCampaign(c)}><Trash2 size={15}/></button>
       </div>
       {preview?.id===c.id&&<div className="mt-3"><AdCreative ad={c} slot="home_inline" variant={c.variant} preview onDismiss={undefined}/></div>}
      </article>
     })}{filtered.length===0&&<p className="rounded-xl border border-dashed border-slate-700 p-8 text-center text-sm text-slate-400">No campaigns match. Create an internal announcement or a direct sponsor.</p>}</div>
    </>:
    <div className="min-w-0 rounded-2xl border border-cyan-400/20 bg-[#0c1e30] p-3 sm:p-5">
     <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-base font-extrabold">{draft.id?"Edit campaign":"Create campaign"}</h3><button type="button" onClick={()=>setDraft(null)} className={btn}><X size={16}/> Close</button></div>
     <div className="mt-3 grid grid-cols-3 gap-1 sm:gap-2">
      <Step number={1} active={step===1}>Goal</Step><Step number={2} active={step===2}>Creative</Step><Step number={3} active={step===3}>Delivery</Step>
     </div>
     {step===1&&<div className="mt-5 space-y-4">
      <p className="text-sm font-semibold">Who is this advertisement for?</p>
      <div className="grid gap-2 sm:grid-cols-2">
       {([{type:"house",title:"Internal promotion",subtitle:"Your features, courses, announcements and community"},
         {type:"direct",title:"Paid sponsorship",subtitle:"Businesses advertising directly with TobixFuoye"}] as const)
        .map(option=><button type="button" key={option.type} onClick={()=>change("advertiser_kind",option.type)}
        className={`min-h-24 rounded-xl border p-4 text-left ${draft.advertiser_kind===option.type?"border-cyan-300 bg-cyan-400/10":"border-slate-700 bg-slate-900/50"}`}>
         <p className="text-sm font-bold">{option.title}</p><p className="mt-1 text-xs leading-5 text-slate-400">{option.subtitle}</p></button>)}
      </div>
      {draft.advertiser_kind==="direct"&&<div className="grid gap-3 sm:grid-cols-2">
       <Field title="Advertiser / business name"><input className={input} value={draft.advertiser_name} onChange={e=>change("advertiser_name",e.target.value)} placeholder="Business or brand"/></Field>
       <Field title="Booked amount (₦), optional"><input className={input} type="number" min={0} value={draft.booked_amount_ngn} onChange={e=>change("booked_amount_ngn",e.target.value)} placeholder="e.g. 15000"/></Field>
      </div>}
     </div>}
     {step===2&&<div className="mt-5 space-y-4">
       <div className="grid gap-3 sm:grid-cols-2">
        <Field title="Headline"><input className={input} maxLength={140} value={draft.title} onChange={e=>change("title",e.target.value)} placeholder="One clear benefit"/></Field>
        <Field title="CTA label"><input className={input} maxLength={45} value={draft.cta_text} onChange={e=>change("cta_text",e.target.value)}/></Field>
        <Field title="Supporting line"><input className={input} maxLength={350} value={draft.subtitle} onChange={e=>change("subtitle",e.target.value)} placeholder="Why should someone click?"/></Field>
        <Field title="Badge (optional)"><input className={input} maxLength={45} value={draft.badge_text} onChange={e=>change("badge_text",e.target.value)} placeholder="Offer, New, Community"/></Field>
       </div>
       <Field title="Destination link"><input className={input} value={draft.cta_link} onChange={e=>change("cta_link",e.target.value)} placeholder="https://..."/></Field>
       <div className="rounded-xl border border-dashed border-slate-600 bg-slate-900/50 p-3"><label className="block text-xs font-semibold text-slate-300">Creative image (optional)
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={uploading} className="mt-2 w-full text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-cyan-400 file:px-3 file:py-2.5 file:font-semibold file:text-slate-950"
         onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file);e.target.value=""}}/></label>
        <p className="mt-2 text-[11px] text-slate-400">{uploading?"Uploading to R2/B2...":"Stored on Cloudflare R2 with Backblaze B2 backup. Creatives without images use a clean neutral placeholder."}</p>
       </div>
       {draft.title&&draft.cta_link&&<div className="space-y-2"><p className="text-xs font-bold text-cyan-300">Live-style preview</p>
        <AdCreative preview slot="home_inline" variant="card"
         ad={{...toApi(draft),id:draft.id||"preview",advertiser_name:draft.advertiser_name,
          advertiser_kind:draft.advertiser_kind,variant:draft.variant} as AdCampaign}/></div>}
     </div>}
     {step===3&&<div className="mt-5 space-y-4">
       <div className="grid gap-3 sm:grid-cols-2">
        <Field title="Ad format"><select className={input} value={draft.variant} onChange={e=>setDraft(d=>d?{...d,variant:e.target.value as AdVariant,slot_key:e.target.value==="interstitial"?"interstitial_global":null}:d)}>
         {Object.entries(variantLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></Field>
        <Field title="Exact placement"><select className={input} value={draft.slot_key||""} onChange={e=>{
           const key=e.target.value as SlotKey
           setDraft(d=>d?{...d,slot_key:key||null,page_target:key?SLOT_INFO[key].target:d.page_target}:d)
         }}>
         <option value="">Any matching slot (legacy)</option>
         {Object.entries(SLOT_INFO).filter(([,info])=>info.variant===draft.variant).map(([key,info])=><option key={key} value={key}>{info.label}</option>)}
        </select></Field>
        <Field title="Eligible pages"><select className={input} value={draft.page_target} disabled={Boolean(draft.slot_key)} onChange={e=>change("page_target",e.target.value as AdTarget)}>
         {targets.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></Field>
        <Field title="Priority (0–100)"><input className={input} type="number" min={0} max={100} value={draft.priority} onChange={e=>change("priority",Number(e.target.value))}/></Field>
        <Field title="Status"><select className={input} value={draft.is_active?"active":"paused"} onChange={e=>change("is_active",e.target.value==="active")}><option value="paused">Paused (review first)</option><option value="active">Active (deliver when eligible)</option></select></Field>
        <Field title="Starts (optional)"><input type="datetime-local" className={input} value={draft.starts_at} onChange={e=>change("starts_at",e.target.value)}/></Field>
        <Field title="Ends (optional)"><input type="datetime-local" className={input} value={draft.ends_at} onChange={e=>change("ends_at",e.target.value)}/></Field>
       </div>
       <div className="flex gap-3 rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-3 text-xs leading-5 text-cyan-100"><ShieldCheck size={19} className="shrink-0"/>Interstitials have a global frequency cap, a visible Close button and auto-close after 6 seconds. External network ads cannot run in pop-ups.</div>
     </div>}
     <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-700 pt-4">
      <button type="button" disabled={step===1} onClick={()=>setStep(v=>Math.max(1,v-1))} className={btn}><ChevronLeft size={16}/> Back</button>
      {step<3?<button type="button" onClick={()=>setStep(v=>Math.min(3,v+1))} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-bold text-slate-950">Next <ArrowRight size={16}/></button>:
       <button type="button" onClick={()=>void saveCampaign()} disabled={working||uploading} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-bold text-slate-950 disabled:opacity-40">{working?<Loader2 size={16} className="animate-spin"/>:<Check size={16}/>} Save campaign</button>}
     </div>
    </div>}
   </section>}
   {page==="placements"&&<section className="space-y-3">
    <div><h3 className="text-base font-bold">Where ads are delivered</h3><p className="mt-1 text-xs leading-5 text-slate-400">Each placement has one controlled location. No network ads during tests, payments or in pop-ups.</p></div>
    <div className="grid gap-3 lg:grid-cols-2">{data?.slots.map(slot=>{
      const edit=slotEdits[slot.slot_key]||slot
      const spec=SLOT_INFO[slot.slot_key]
      if(!spec)return null
      return <article key={slot.slot_key} className="min-w-0 rounded-2xl border border-slate-700 bg-[#0c1e30] p-3 sm:p-4">
       <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm font-bold">{slot.label}</p><p className="mt-1 text-xs leading-5 text-slate-400">{spec.description}</p></div>
        <button type="button" aria-pressed={edit.active} onClick={()=>setSlotEdits(v=>({...v,[slot.slot_key]:{...edit,active:!edit.active}}))}
         className={`shrink-0 rounded-full px-3 py-2 text-[11px] font-bold ${edit.active?"bg-emerald-400/15 text-emerald-300":"bg-slate-800 text-slate-400"}`}>{edit.active?"Enabled":"Disabled"}</button>
       </div>
       <p className="mt-2 text-[11px] text-slate-500">{slot.page_target} · {variantLabels[slot.variant]}</p>
       {spec.networkAllowed&&<div className="mt-3 grid gap-2 border-t border-slate-700 pt-3 sm:grid-cols-2">
        <Field title="Delivery preference"><select className={input} value={edit.delivery_mode} onChange={e=>setSlotEdits(v=>({...v,[slot.slot_key]:{...edit,delivery_mode:e.target.value as DeliveryMode}}))}>
         <option value="internal_first">Own ads first</option><option value="network_first">External network first</option><option value="alternate">Alternate</option></select></Field>
        <Field title="Legacy AdSense unit ID (optional)"><input className={input} inputMode="numeric" value={edit.network_slot_id||""} placeholder="1234567890" onChange={e=>setSlotEdits(v=>({...v,[slot.slot_key]:{...edit,network_slot_id:e.target.value}}))}/></Field>
        <label className="flex items-center gap-2 text-xs text-slate-300 sm:col-span-2"><input type="checkbox" className="accent-cyan-400" checked={edit.network_enabled} onChange={e=>setSlotEdits(v=>({...v,[slot.slot_key]:{...edit,network_enabled:e.target.checked}}))}/> Allow external network on this placement (Adsterra first)</label>
       </div>}
       {slot.slot_key!=="interstitial_global"&&slot.variant!=="floating"&&<div className="mt-3 max-w-sm">
        <Field title="Rotate own/direct sponsor cards when visible">
         <select className={input} value={edit.rotation_seconds??45}
          onChange={e=>setSlotEdits(v=>({...v,[slot.slot_key]:{...edit,rotation_seconds:Number(e.target.value)}}))}>
          <option value={0}>Off</option>{[30,45,60,90,120,180].map(sec=><option key={sec} value={sec}>Every {sec} seconds</option>)}
         </select>
        </Field>
        <p className="mt-1 text-xs leading-5 text-slate-400">Only changes if 2+ matching campaigns are available. Does not reload Adsterra.</p>
       </div>}
       <button type="button" disabled={working} onClick={()=>void savePlacement(edit)} className={btn+" mt-3 w-full sm:w-auto"}><Check size={15}/> Save placement</button>
      </article>
    })}</div>
   </section>}
   {page==="networks"&&<section className="max-w-2xl space-y-4">
     <div className="rounded-2xl border border-cyan-400/30 bg-gradient-to-br from-[#103049] to-[#0b1d2b] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
       <p className="text-base font-extrabold text-cyan-200">Adsterra · Primary external network</p>
       <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${data?.adsterra.enabled?"bg-emerald-300/10 text-emerald-200":"bg-amber-300/10 text-amber-200"}`}>{data?.adsterra.enabled?"Enabled":"Paused"}</span>
      </div>
      <p className="mt-3 text-sm leading-7 text-slate-300">TobixFuoye will use Adsterra Native Banners and standard Banners in our designated sponsored slots. Internal and directly sold sponsor campaigns remain supported.</p>
      <p className="mt-3 text-xs leading-6 text-slate-300">Approved Adsterra code integrated: Native Banner, 300×250, 320×50 and 728×90. Your second 300×250 snippet was identical, and the separate 320×50 mobile code has now been added.</p>
       <p className="mt-3 rounded-xl border border-cyan-300/20 bg-cyan-300/5 p-3 text-xs leading-6 text-cyan-100">To show external advertisements, enable Adsterra here and open Placements to allow the network in selected public slots. Choose “External network first” or “Alternate.” Existing direct and internal promotions remain available.</p>
       <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" disabled={working||Boolean(data?.adsterra.enabled)}
         onClick={()=>void saveAdsterra(true)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 font-bold text-slate-950 disabled:opacity-40"><PlayCircle size={16}/> Enable Adsterra</button>
        <button type="button" disabled={working||!data?.adsterra.enabled}
         onClick={()=>void saveAdsterra(false)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-500 px-4 font-bold text-slate-200 disabled:opacity-40"><PauseCircle size={16}/> Pause network</button>
       </div>
      </div>
      <div className="space-y-4 rounded-2xl border border-cyan-500/30 bg-[#0c1e30] p-4 sm:p-5">
      <h3 className="text-base font-bold">Welcome pop-up controls</h3>
      <p className="text-xs leading-6 text-slate-400">For TobixFuoye-owned and direct-sponsor campaigns only. The pop-up can always be closed immediately, auto-dismisses, appears at most once per session and never interrupts a timed CBT exam.</p>
      <label className="flex items-center gap-2 text-sm font-semibold text-slate-200"><input type="checkbox" className="accent-cyan-400" checked={runtimeForm.interstitial_enabled} onChange={e=>setRuntimeForm(v=>({...v,interstitial_enabled:e.target.checked}))}/> Enable welcome promotions</label>
      <Field title={`Auto-close after ${runtimeForm.interstitial_auto_close_seconds} seconds`}>
       <input type="range" min={10} max={15} step={1} value={runtimeForm.interstitial_auto_close_seconds} onChange={e=>setRuntimeForm(v=>({...v,interstitial_auto_close_seconds:Number(e.target.value)}))} className="mt-3 w-full accent-cyan-300" />
       <span className="mt-1 flex justify-between text-[11px] text-slate-400"><span>10s</span><span>15s</span></span>
      </Field>
      <button type="button" disabled={working} onClick={()=>void saveRuntime()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 font-bold text-slate-950 disabled:opacity-50"><Check size={16}/> Save pop-up timing</button>
     </div>
    <div><h3 className="text-base font-bold">External ad networks</h3><p className="mt-1 text-xs leading-5 text-slate-400">Adsterra uses the three confirmed publisher ad tags. AdSense remains optional and disabled by default.</p></div>
    <div className="space-y-4 rounded-2xl border border-slate-700 bg-[#0c1e30] p-4 sm:p-5">
     <div><p className="font-bold">Optional: Google AdSense</p><p className="mt-1 text-xs leading-5 text-slate-400">Manual responsive units only. The provider reports its own earnings; internal Ad Studio doesn't invent network revenue.</p></div>
     <Field title="Publisher ID"><input className={input} placeholder="ca-pub-1234567890123456" value={networkForm.publisher_id} onChange={e=>setNetworkForm(v=>({...v,publisher_id:e.target.value}))}/></Field>
     <label className="flex items-center gap-2 text-xs font-semibold text-slate-200"><input type="checkbox" className="accent-cyan-400" checked={networkForm.enabled} onChange={e=>setNetworkForm(v=>({...v,enabled:e.target.checked}))}/> Enable AdSense after account approval</label>
     <p className="text-xs leading-5 text-slate-400">Next, open Placements and enter the ad-unit slot ID for each eligible location. Google ads cannot appear in our custom welcome pop-up or floating cards.</p>
     <button type="button" disabled={working} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-bold text-slate-950 disabled:opacity-40" onClick={()=>void saveNetwork()}><Check size={16}/> Save network settings</button>
    </div>
   </section>}
   {page==="inquiries"&&<section className="space-y-3">
     <div><h3 className="text-base font-bold">Advertising enquiries</h3><p className="mt-1 text-xs leading-5 text-slate-400">Requests received through the public Advertise page. Contact details are only visible to trusted admins.</p></div>
     {(data?.inquiries||[]).map(item=><article key={item.id} className="rounded-2xl border border-slate-700 bg-[#0c1e30] p-3 sm:p-4">
       <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-[11px] font-semibold uppercase tracking-widest text-cyan-300">{item.interested_placement} · {item.budget_band.replaceAll("_"," ")}</p>
          <h4 className="mt-1 text-sm font-bold text-white">{item.business_name}</h4><p className="mt-1 text-xs text-slate-400">{item.contact_name} · {new Date(item.created_at).toLocaleDateString()}</p></div>
        <span className="rounded-full border border-slate-600 px-3 py-1 text-xs font-semibold capitalize text-slate-300">{item.status}</span>
       </div>
       <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">{item.message}</p>
       <div className="mt-3 flex flex-wrap items-center gap-3 text-xs"><a href={`mailto:${item.email}`} className="break-all font-semibold text-cyan-300 hover:underline">{item.email}</a>
         {item.whatsapp&&<span className="text-slate-300">{item.whatsapp}</span>}</div>
       <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-700 pt-3">
        <label className="min-w-[12rem] flex-1 text-xs text-slate-400">Review status
         <select className={input} value={item.status} disabled={working} onChange={e=>void updateInquiry(item,e.target.value as SponsorInquiry["status"])}>
          <option value="new">New</option><option value="contacted">Contacted</option><option value="approved">Approved</option><option value="closed">Closed</option>
         </select></label>
       </div>
     </article>)}
     {!data?.inquiries.length&&<p className="rounded-xl border border-dashed border-slate-700 p-8 text-center text-sm text-slate-400">No advertiser enquiries yet. Share the Advertise page with potential partners.</p>}
    </section>}
   {page==="analytics"&&<section className="space-y-4">
    <div><h3 className="text-base font-bold">Campaign performance · last 30 days</h3><p className="mt-1 text-xs leading-5 text-slate-400">Session-deduplicated ad events for your own/direct campaigns. External network revenue is only available in its provider dashboard.</p></div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{[
     ["Recorded views",a.impressions],["Recorded clicks",a.clicks],["Dismissals",a.dismissals]
    ].map(([label,value])=><div key={String(label)} className="rounded-2xl border border-slate-700 bg-[#0c1e30] p-4"><p className="text-xs text-slate-400">{label}</p><p className="mt-2 text-2xl font-bold tabular-nums">{fmtN(Number(value))}</p></div>)}</div>
    <div className="rounded-2xl border border-slate-700 bg-[#0c1e30] p-4"><p className="text-xs font-bold text-slate-300">Direct sponsor bookings (manual records)</p><p className="mt-1 text-2xl font-bold text-cyan-300">{fmtMoney(data?.campaigns.filter(c=>c.advertiser_kind==="direct").reduce((n,c)=>n+Number(c.booked_amount_ngn||0),0)||0)}</p><p className="mt-1 text-xs text-slate-400">Booked campaign value, not verified payment or earned advertising revenue.</p></div>
    <div className="overflow-x-auto rounded-xl border border-slate-700"><table className="w-full min-w-[500px] text-left text-xs"><thead className="bg-slate-900 text-slate-300"><tr><th className="p-3">Campaign</th><th className="p-3">Views</th><th className="p-3">Clicks</th><th className="p-3">Dismissals</th></tr></thead><tbody>{(data?.campaigns||[]).map(c=>{const x=data?.analytics.byCampaign[c.id];return <tr key={c.id} className="border-t border-slate-700/70"><td className="max-w-[220px] truncate p-3">{c.title}</td><td className="p-3 tabular-nums">{fmtN(x?.impressions||0)}</td><td className="p-3 tabular-nums">{fmtN(x?.clicks||0)}</td><td className="p-3 tabular-nums">{fmtN(x?.dismissals||0)}</td></tr>})}</tbody></table></div>
   </section>}
  </>}
 </div>
}
