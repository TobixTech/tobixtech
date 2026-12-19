"use client"
import { useCallback,useEffect,useRef,useState, type FormEvent } from "react"

type Item={id:string;title:string;description:string;category:string;campus:string;condition:string;price_naira:number;move_out_sale?:boolean;owned?:boolean;state?:string;revision?:number;moderation_note?:string|null}
type Inquiry={id:string;listing_id:string;initial_message:string;seller_reply:string|null;unibix_marketplace_listings:{title:string;state:string}}
type Report={id:string;listing_id:string;reason:string;unibix_marketplace_listings:Item}
type Mode="browse"|"mine"|"buyer"|"seller"|"moderation-queue"
type Form={title:string;description:string;category:string;campus:string;condition:string;price:string;moveOutSale:boolean}
type Args={action:string;[key:string]:unknown}
const initial:Form={title:"",description:"",category:"textbooks",campus:"oye",condition:"good",price:"",moveOutSale:false}
const categoryNames={"textbooks":"Textbooks","room-essentials":"Room essentials","electronics":"Electronics","other":"Other"}
const conditionNames={"like-new":"Like new","good":"Good","fair":"Fair"}
const campusNames={"oye":"Oye","ikole":"Ikole"}
const reasonNames={"scam":"Possible scam","prohibited":"Prohibited item","contact-info":"Public contact information","misleading":"Misleading listing","other":"Other"}
const labels={browse:"Browse",mine:"My listings",buyer:"My inquiries",seller:"Seller inbox","moderation-queue":"Staff review"}
const control="rounded-lg border bg-background px-3 py-2"
const button=control+" disabled:opacity-50"
const detail=(x:Item)=>({action:"edit",id:x.id,revision:x.revision})
const names=(x:Record<string,string>,key:string)=>x[key]??key
const amount=new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0})

async function post<T>(args:Args,signal?:AbortSignal):Promise<T>{
 const response=await fetch("/api/unibix/marketplace",{method:"POST",cache:"no-store",credentials:"same-origin",signal,headers:{"Content-Type":"application/json"},body:JSON.stringify(args)})
 const payload=await response.json()
 if(!response.ok)throw new Error(typeof payload?.error==="string"?payload.error:"Marketplace request failed.")
 return payload as T
}

export function MarketplaceClient({admin,staffOnly=false}:{admin:boolean;staffOnly?:boolean}){
 const [mode,setMode]=useState<Mode>(staffOnly?"moderation-queue":"browse"),[page,setPage]=useState(0),[more,setMore]=useState(false)
 const [rows,setRows]=useState<Item[]>([]),[inbox,setInbox]=useState<Inquiry[]>([]),[reports,setReports]=useState<Report[]>([])
 const [form,setForm]=useState(initial),[editing,setEditing]=useState<Item|null>(null),[formOpen,setFormOpen]=useState(false)
 const [error,setError]=useState(""),[feedback,setFeedback]=useState(""),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[refresh,setRefresh]=useState(0)
 const [searchInput,setSearchInput]=useState(""),[search,setSearch]=useState("")
 const [category,setCategory]=useState(""),[campus,setCampus]=useState(""),[moveOut,setMoveOut]=useState(false)
 const [text,setText]=useState<Record<string,string>>({}),[reason,setReason]=useState<Record<string,string>>({})
 const flight=useRef(false),draftId=useRef<string|null>(null)
 const formEdit=(field:keyof Form,value:string)=>setForm(f=>({...f,[field]:value}))
 const select=useCallback((value:Mode)=>{if(value===mode&&page===0)return;setMode(value);setPage(0);setRows([]);setInbox([]);setReports([]);setMore(false);setError("");setFeedback("")},[mode,page])
 useEffect(()=>{
   const stop=new AbortController()
   const action=mode==="buyer"||mode==="seller"?"inbox":mode
   setLoading(true);setError("")
   void post<{items:Item[]|Inquiry[];reports?:Report[];hasMore:boolean}>({action,page,
     ...(action==="inbox"?{as:mode}:{}),
     ...(action==="browse"?{...(category?{category}:{}),...(campus?{campus}:{}),...(moveOut?{moveOut:true}:{}),...(search?{search}:{})}:{})},stop.signal)
     .then(r=>{if(stop.signal.aborted)return;setMore(r.hasMore);setRows(action==="inbox"?[]:r.items as Item[]);setInbox(action==="inbox"?r.items as Inquiry[]:[]);setReports(r.reports??[])})
     .catch(e=>{if(!stop.signal.aborted){setRows([]);setInbox([]);setReports([]);setError(message(e));setMore(false)}})
     .finally(()=>{if(!stop.signal.aborted)setLoading(false)})
   return()=>stop.abort()
 },[mode,page,category,campus,moveOut,search,refresh])
 async function run(args:Args,success:string,onDone?:()=>void){
   if(flight.current)return
   flight.current=true;setBusy(true);setError("");setFeedback("")
   try{await post(args);onDone?.();setFeedback(success);setRefresh(n=>n+1)}
   catch(e){setError(message(e))}
   finally{flight.current=false;setBusy(false)}
 }
 function save(e:FormEvent){
  e.preventDefault()
  const submitForReview=(e.nativeEvent as SubmitEvent).submitter?.getAttribute("value")==="review"
  const value=form.price.trim()
  const priceNaira=Number(value.replace(/,/g,""))
  if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(value)||!Number.isInteger(priceNaira)||priceNaira<1||priceNaira>1000000){
    setError("Enter a whole-naira price from ₦1 to ₦1,000,000.");return
  }
  const args:Args=editing?detail(editing):{action:"create",id:(draftId.current??=globalThis.crypto.randomUUID())}
  void run({...args,...form,priceNaira,submitForReview},submitForReview?"Sent to staff. Check My listings for its review status.":"Draft saved.",()=>{
    setForm(initial);setEditing(null);setFormOpen(false);draftId.current=null;setPage(0)
  })
 }
 function loadDraft(x:Item){
  setEditing(x);setFormOpen(true);setForm({title:x.title,description:x.description,category:x.category,campus:x.campus,condition:x.condition,price:String(x.price_naira),moveOutSale:x.move_out_sale===true})
 }
 const btn=(label:string,fn:()=>void)=> <button className={button} disabled={busy||loading} onClick={fn}>{label}</button>
 const note=(key:string,hint:string)=><input className={control+" max-w-full"} value={text[key]??""} aria-label={hint} placeholder={hint} maxLength={240} onChange={e=>setText(t=>({...t,[key]:e.target.value}))}/>
 return <section className="space-y-5">
   {!staffOnly&&<div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-4 sm:p-6">
     <div><h2 className="text-lg font-semibold">Buy and sell on campus</h2><p className="mt-1 text-sm text-muted-foreground">List an item you no longer need or contact a seller privately.</p></div>
     <button type="button" disabled={busy} className="min-h-11 rounded-xl bg-cyan-300 px-4 py-2 font-semibold text-slate-950 disabled:opacity-50" onClick={()=>{select("mine");setFormOpen(true)}}>Sell an item</button>
   </div>}
   {!staffOnly&&<nav aria-label="Marketplace sections" className="flex flex-wrap gap-2">{(Object.keys(labels) as Mode[]).filter(x=>admin||x!=="moderation-queue").map(x=><button key={x} className={`${button} min-h-11 data-[selected=true]:border-cyan-500 data-[selected=true]:font-semibold`} type="button" disabled={busy} aria-pressed={mode===x} data-selected={mode===x} onClick={()=>select(x)}>{labels[x]}</button>)}</nav>}
   {mode==="browse"&&<div className="grid gap-3 rounded-2xl border bg-card p-4">
     <form className="flex flex-wrap gap-2" onSubmit={e=>{e.preventDefault();setSearch(searchInput.trim());setPage(0)}}>
       <input className={control+" min-w-0 flex-1"} type="search" aria-label="Search listing titles" placeholder="Search items" maxLength={60} value={searchInput} onChange={e=>setSearchInput(e.target.value)}/>
       <button type="submit" className={button} disabled={busy}>Search</button>
     </form>
     <div className="flex flex-wrap items-center gap-3">
     <label><input type="checkbox" checked={moveOut} onChange={e=>{setMoveOut(e.target.checked);setPage(0)}}/> Move-out sales · lowest price first</label>
     <label>Category <select className={control} value={category} onChange={e=>{setCategory(e.target.value);setPage(0)}}><option value="">All</option>{options(categoryNames)}</select></label>
     <label>Campus <select className={control} value={campus} onChange={e=>{setCampus(e.target.value);setPage(0)}}><option value="">All</option>{options(campusNames)}</select></label>
     {(category||campus||moveOut||search)&&<button type="button" className={button} onClick={()=>{setCategory("");setCampus("");setMoveOut(false);setSearch("");setSearchInput("");setPage(0)}}>Clear filters</button>}
     </div>
   </div>}
   {mode==="mine"&&formOpen&&<form onSubmit={save} className="grid gap-3 rounded-xl border p-4">
     <h2 className="text-lg font-bold">{editing?"Edit listing draft":"Create a listing"}</h2>
     <p className="text-sm text-muted-foreground">Leave out contact details, payment information, and links. Only approved listings become visible to other students. Do not list dangerous or regulated items.</p>
     <label>Title <input className={control} required minLength={5} maxLength={80} value={form.title} onChange={e=>formEdit("title",e.target.value)}/></label>
     <label className="grid gap-1">Description (10 characters minimum) <textarea className={control} required minLength={10} maxLength={600} value={form.description} onChange={e=>formEdit("description",e.target.value)}/></label>
     <label>Price (₦) <input className={control} required inputMode="numeric" maxLength={9} placeholder="120,000" value={form.price} onChange={e=>formEdit("price",e.target.value)}/></label>
     <label>Category <select className={control} value={form.category} onChange={e=>formEdit("category",e.target.value)}>{options(categoryNames)}</select></label>
     <label>Campus <select className={control} value={form.campus} onChange={e=>formEdit("campus",e.target.value)}>{options(campusNames)}</select></label>
     <label><input type="checkbox" checked={form.moveOutSale} onChange={e=>setForm(f=>({...f,moveOutSale:e.target.checked}))}/> I’m selling this as I move out</label>
     <label>Condition <select className={control} value={form.condition} onChange={e=>formEdit("condition",e.target.value)}>{options(conditionNames)}</select></label>
     <div className="flex flex-wrap gap-2">
       <button className={button+" bg-cyan-300 text-slate-950"} disabled={busy} type="submit" value="review">Submit for review</button>
       <button className={button} disabled={busy} type="submit" value="draft">Save draft</button>
       <button type="button" className={button} disabled={busy} onClick={()=>setFormOpen(false)}>Close form</button>
     </div>
   </form>}
   {loading&&<p role="status">Loading marketplace…</p>}
   {error&&<div role="alert" className="space-y-2 rounded-xl border border-red-500/30 p-4"><p>{error}</p><button type="button" className={`${button} min-h-11`} disabled={busy||loading} onClick={()=>setRefresh(n=>n+1)}>Try again</button></div>}{feedback&&<p role="status">{feedback}</p>}
   {!loading&&!error&&!rows.length&&!inbox.length&&!reports.length&&<div className="space-y-2 rounded-xl border border-dashed p-5">
     <h2 className="font-semibold">{mode==="browse"?(category||campus||moveOut||search?"No matching listings":"No approved listings yet"):mode==="mine"?"You haven’t listed anything yet":mode==="buyer"?"No enquiries sent":mode==="seller"?"No buyer enquiries yet":"Nothing waiting for staff review"}</h2>
     <p className="text-sm text-muted-foreground">{mode==="browse"?(category||campus||moveOut||search?"Try clearing the filters to see more items.":"New listings appear here after staff approve them. Have something to sell? Start with Sell an item above."):mode==="mine"?"Use Sell an item to submit a listing for review or save it as a draft.":mode==="buyer"?"Open a listing to send a private enquiry.":mode==="seller"?"Messages from interested buyers will appear here.":"New submissions and reports will appear here."}</p>
   </div>}
   {!loading&&rows.map(x=><article key={x.id} className="space-y-2 rounded-xl border p-4">
     <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-lg font-semibold">{x.title}</h2><p className="font-bold tabular-nums text-cyan-700 dark:text-cyan-300">{amount.format(x.price_naira)}</p></div>
     <p>{x.move_out_sale?"Move-out sale · ":""}{names(categoryNames,x.category)} · {names(campusNames,x.campus)} · {names(conditionNames,x.condition)}{x.state?" · "+x.state:""}</p>
     <p className="whitespace-pre-wrap break-words">{x.description}</p>{x.moderation_note&&<p>Review note: {x.moderation_note}</p>}
     {mode==="mine"&&<div className="flex flex-wrap gap-2">
       {(x.state==="draft"||x.state==="rejected")&&btn("Edit draft",()=>loadDraft(x))}
       {x.state==="draft"&&btn("Submit for review",()=>void run({action:"submit",id:x.id,revision:x.revision},"Submitted for staff review."))}
       {x.state==="published"&&btn("Mark sold",()=>void run({action:"sold",id:x.id,revision:x.revision},"Marked sold and removed from browse."))}
       {["draft","rejected","published","pending"].includes(x.state??"")&&btn("Withdraw",()=>void run({action:"withdraw",id:x.id,revision:x.revision},"Listing withdrawn."))}
     </div>}
     {mode==="browse"&&x.owned&&btn("Manage your listing",()=>select("mine"))}
     {mode==="browse"&&!x.owned&&<details><summary>Inquire or report</summary><div className="mt-2 flex flex-wrap gap-2">
       {note(x.id,"Private inquiry")}
       {btn("Send to seller",()=>void run({action:"inquire",id:x.id,message:text[x.id]},"Inquiry sent privately. Check My inquiries for a reply."))}
       <select aria-label="Report reason" className={control} value={reason[x.id]??"scam"} onChange={e=>setReason(t=>({...t,[x.id]:e.target.value}))}>{options(reasonNames)}</select>
       {btn("Report",()=>void run({action:"report",id:x.id,reason:reason[x.id]??"scam"},"Report submitted privately."))}
     </div></details>}
     {mode==="moderation-queue"&&<div className="flex flex-wrap gap-2">{note(x.id,"Staff review note")}
       {btn("Approve listing",()=>void run({action:"moderate",decision:"publish",id:x.id,revision:x.revision},"Listing approved."))}
       {btn("Reject listing",()=>void run({action:"moderate",decision:"reject",id:x.id,revision:x.revision,note:text[x.id]},"Listing rejected."))}
     </div>}
   </article>)}
   {!loading&&inbox.map(x=><article key={x.id} className="space-y-2 rounded-xl border p-4">
     <h2 className="font-semibold">{x.unibix_marketplace_listings.title}</h2><p>Inquiry: {x.initial_message}</p>
     {x.seller_reply?<p>Seller: {x.seller_reply}</p>:mode==="seller"?<div className="flex flex-wrap gap-2">
       {note(x.id,"Private reply")}{btn("Reply",()=>void run({action:"reply",id:x.id,message:text[x.id]},"Private reply sent."))}
     </div>:<p>Waiting for the seller to respond.</p>}
   </article>)}
   {!loading&&reports.map(r=>{
     const x=r.unibix_marketplace_listings
     return <article key={r.id} className="space-y-2 rounded-xl border p-4">
       <h2 className="font-semibold">Reported listing: {x.title}</h2><p>{names(reasonNames,r.reason)} · {x.state}</p><p>{x.description}</p>
       <div className="flex flex-wrap gap-2">{note("report-"+x.id,"Reason for hiding")}
         {["published","sold"].includes(x.state??"")&&btn("Hide listing",()=>void run({action:"moderate",decision:"hide",id:x.id,revision:x.revision,note:text["report-"+x.id]},"Listing hidden."))}
         {btn("Resolve this report",()=>void run({action:"resolve-reports",id:r.id},"This report was resolved."))}
       </div>
     </article>
   })}
   <div className="flex flex-wrap gap-2">
     {page>0&&btn("Previous page",()=>setPage(p=>p-1))}
     {more&&btn("Next page",()=>setPage(p=>p+1))}
     {btn("Refresh",()=>setRefresh(n=>n+1))}
   </div>
 </section>
}
const message=(e:unknown)=>e instanceof Error?e.message:"Marketplace request failed."
const options=(map:Record<string,string>)=>Object.entries(map).map(([value,label])=><option key={value} value={value}>{label}</option>)
