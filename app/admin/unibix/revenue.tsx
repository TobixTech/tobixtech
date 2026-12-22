import {redirect} from "next/navigation"
import {revalidatePath} from "next/cache"
import {requireUniBixAdmin} from "./admin-access"
import {createServiceClient} from "@/lib/supabase/service"
import {ready,previewOnly} from "@/lib/revenue/core"
import {uuid} from "@/lib/revenue/service"
import {verify} from "@/lib/revenue/payments"

const path="/admin/unibix/revenue"
const fields={
 standard:"Standard price (₦)",founding:"Founding price (₦)",months:"Pass length in months",transition_days:"Existing students · days",trial_days:"New students · days",
 basic_sets:"Basic · sets per day",plus_sets:"Plus · sets per day",basic_ai:"Basic · AI credits",plus_ai:"Plus · AI credits",basic_chapters:"Basic · online chapters per guide",
 daily_usd:"Daily AI ceiling ($)",monthly_usd:"Monthly AI ceiling ($)"
}
const switches={departments:"Department invitations",ai_meter:"AI spending controls",single_login:"Single online session",sales:"Start subscriptions and limits",rentals:"Managed rental pilot",rewards:"Rewarded placements"}
const card="rounded-3xl border border-slate-700 bg-slate-900 p-5 space-y-4"
const grid="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
const input="mt-1 block min-h-11 w-full rounded-xl border border-slate-600 bg-slate-950 p-3 text-sm text-white"
const action="rounded-xl bg-cyan-300 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-100"
const ngn=(v:number)=>"₦"+v.toLocaleString("en-NG",{maximumFractionDigits:2})
const gates=():Record<string,boolean>=>({
 sales:process.env.UNIBIX_PAYMENTS_READY==="1",
 single_login:process.env.UNIBIX_SESSION_READY==="1",
 rentals:process.env.UNIBIX_RENTALS_READY==="1",
 rewards:process.env.UNIBIX_REWARDS_READY==="1"
})
async function save(form:FormData){
 "use server"
 const actor=(await requireUniBixAdmin()).id
 if(!ready())return
 const db=createServiceClient()
 const field=(k:string)=>String(form.get(k)??"").trim()
 const op=field("op")
 let ok=false
 try{
   if(op==="adjust"){
     const email=field("email").toLowerCase()
     const {data:profile}=await db.from("user_profiles").select("auth_user_id").eq("email",email).maybeSingle()
     if(!profile?.auth_user_id||!uuid(field("ticket")))throw Error()
     const {data}=await db.auth.admin.getUserById(profile.auth_user_id)
     if(data.user?.email?.toLowerCase()!==email||!data.user.email_confirmed_at)throw Error()
     const {error}=await db.rpc("plus_adjust",{p_actor:actor,p_student:profile.auth_user_id,p_operation:field("operation"),p_units:Number(field("units")),p_reason:field("reason"),p_ticket:field("ticket")})
     ok=!error
   }else if(op==="verify")ok=await verify(field("ref"))
   else if(op==="visit"){
     const {error}=await db.rpc("plus_visit_step",{p_id:field("visit"),p_actor:actor,p_staff:true,p_next:field("next"),
       p_note:field("note").slice(0,1000),p_hours:Number(field("hours"))||null,p_price:Number(field("price"))||null})
     ok=!error
   }else if(op==="message"){
     const {error}=await db.from("plus_messages").insert({sender:actor,visit:field("visit"),staff:true,internal:field("internal")==="on",message:field("message")})
     ok=!error
   }else{
     const detail:Record<string,unknown>={}
     if(op==="policy"||op==="switch"){
       const {data:before}=await db.from("plus_policy").select("*").single()
       if(!before)throw Error()
       if(op==="policy"){
         for(const k of Object.keys(fields)){
           if(!field(k)||!Number.isFinite(Number(field(k))))throw Error()
           const value=Number(field(k))
           if(k==="basic_chapters"&&(!Number.isInteger(value)||value<1||value>100))throw Error()
           detail[k]=value
         }
       }else{
         const k=field("feature"),enabled=field("enabled")==="true"
         if(!Object.hasOwn(switches,k)||enabled===before[k]||(enabled&&gates()[k]===false))throw Error()
         if(k==="sales"&&enabled){
           if(field("confirm")!=="ACTIVATE"||!process.env.KORAPAY_SECRET_KEY)throw Error()
           detail.activated=before.activated??new Date().toISOString()
         }
         detail[k]=enabled
       }
     }else if(op==="cost"){
       if(!field("label")||!field("season")||!field("date"))throw Error()
       Object.assign(detail,{label:field("label").slice(0,120),season:field("season"),paid_on:field("date"),amount_ngn:Number(field("amount"))})
     }else if(op==="group"){
       if(!uuid(field("rep"))||!field("department"))throw Error()
       const {data}=await db.auth.admin.getUserById(field("rep"))
       if(!data.user?.email_confirmed_at||data.user.is_anonymous)throw Error()
       Object.assign(detail,{department:field("department").slice(0,120),representative:field("rep"),seats:Number(field("seats"))})
     }else if(op==="toggle"&&uuid(field("group"))){
       Object.assign(detail,{id:field("group"),active:field("active")==="true"})
     }else throw Error()
     const {error}=await db.rpc("plus_manage",{p_actor:actor,p_action:op==="switch"?"policy":op,p_detail:detail})
     ok=!error
   }
 }catch{ok=false}
 revalidatePath(path)
 redirect(path+"?tab="+encodeURIComponent(field("tab"))+"&status="+(ok?"saved":"failed"))
}

export default async function Revenue({query}:{query:Promise<Record<string,string|string[]|undefined>>}){
 await requireUniBixAdmin()
 const params=await query
 const tabs=["Overview","Activation","Access","Students","Payments","Departments","Rentals","Costs","Audit"]
 const tab=tabs.find(t=>t===params.tab)||tabs[0]
 if(previewOnly())return <section className={card}>
   <p className="text-xs font-bold uppercase tracking-widest text-cyan-300">Revenue Centre · Read only</p>
   <h2 className="text-2xl font-bold">Complimentary preview</h2>
   <div className={grid}>{["Student access · Free","KoraPay checkout · Off","New CBT limits · Off","Rewarded ads · Off"].map(text=><div className="rounded-xl bg-slate-950 p-4" key={text}>{text}</div>)}</div>
   <p>No new charges or trials can start. Existing AI limits still apply.</p>
   <a className="inline-block py-3 text-cyan-200" href="/plus">Open the student preview →</a>
 </section>
 if(!ready())return <section className={card}>Revenue Centre is in staging. No limits or charges have been enabled.</section>
 const db=createServiceClient()
 const {data:p}=await db.from("plus_policy").select("*").single()
 if(!p)return <p role="alert">Revenue settings unavailable. No changes made.</p>
 const key=<input type="hidden" name="tab" value={tab}/>
 const source=({Payments:"plus_ledger",Departments:"plus_groups",Rentals:"plus_visits",Costs:"plus_costs",Audit:"plus_audit"} as Record<string,string>)[tab]
 const offset=Math.min(100000,Math.max(0,parseInt(String(params.offset),10)||0))
 const list=source?await db.from(source).select(tab==="Payments"?"ref,amount,status,kind,created_at,paid_at,fee":tab==="Rentals"?"*,accommodations(name)":tab==="Departments"?"*,plus_invites(count)":"*").order(tab==="Costs"?"paid_on":tab==="Rentals"?"updated_at":"created_at",{ascending:false}).range(offset,offset+19).overrideTypes<Record<string,any>[],{merge:false}>():null
 const conversations=tab==="Rentals"&&list?.data?.length?await db.from("plus_messages").select("*").in("visit",list.data.map(r=>r.id)).order("created_at",{ascending:false}).limit(200):null
 const [{data:stats},{data:metrics}]=tab==="Overview"?await Promise.all([db.rpc("plus_summary"),db.rpc("plus_operations")]):[{data:null},{data:null}]
 return <div className="space-y-5">
   <section className="rounded-3xl border border-cyan-300/25 bg-gradient-to-br from-teal-950 to-slate-950 p-5 text-white">
    <p className="text-xs font-bold uppercase tracking-widest text-cyan-200">UniBix Plus · {p.sales?"Sales live":"Sales off"}</p>
    <h2 className="mt-2 text-2xl font-bold">{p.sales?"Paid subscriptions":"Complimentary access"}</h2>
    <div className="mt-3 flex flex-wrap gap-3"><a className={action} href="/admin/unibix/activation">Manage activation →</a><a className="py-3 underline" href="/admin/unibix/features">App feature controls</a></div>
   </section>
   <nav className="flex flex-wrap gap-2">{tabs.map(t=><a key={t} className={tab===t?action:"rounded-xl border border-slate-700 px-4 py-3 text-sm hover:border-cyan-300"} href={path+"?tab="+t}>{t==="Access"?"Pricing & limits":t}</a>)}</nav>
   {params.status&&<p role="status" className="rounded-xl bg-slate-800 p-3">{params.status==="saved"?"Confirmed.":"Could not confirm. Check the details and refresh before retrying."}</p>}
   {tab==="Overview"&&(metrics?<section className={card}>
     <h2 className="text-xl font-bold">Needs attention</h2>
     <div className={grid}>
      <a href={path+"?tab=Payments"} className="rounded-2xl border border-amber-300/30 p-4 text-amber-200">{metrics.overdue} unconfirmed for 30+ minutes →</a>
      <a href={path+"?tab=Rentals"} className="rounded-2xl border border-cyan-300/30 p-4">{metrics.checking} availability checks · {metrics.inspections} inspections · {metrics.awaiting_hold} awaiting holds · {metrics.expired} expired holds →</a>
      <a href="/admin/unibix/housing" className="rounded-2xl border border-cyan-300/30 p-4">{metrics.requests} rental approvals waiting →</a>
     </div>
     <h3 className="font-bold">Subscription checkouts · Last 30 days</h3>
     <p className="text-2xl font-semibold text-cyan-200">{metrics.opened?Math.round(100*metrics.settled/metrics.opened)+"% confirmed":"No checkouts yet"}</p>
     <p>{metrics.settled} paid of {metrics.opened} started · {metrics.refunded} refunded · {ngn(metrics.collected||0)} confirmed</p>
     <p className="text-sm text-slate-300">Unfinished checkouts are excluded from revenue. A pending order does not prove payment.</p>
     <h3 className="font-bold">Current access</h3>
     <p>{metrics.paying} paying · {metrics.sponsored} sponsored · {metrics.grants} complimentary grants · {metrics.expiring} expiring within seven days</p>
     <div className="flex flex-wrap gap-4 text-cyan-200 underline"><a href="/admin?section=ads">Manage sponsorships</a><a href="/admin/unibix/features">Campus launches</a><a href="/admin/unibix/activation">Subscription controls</a></div>
   </section>:<p>Operational totals unavailable.</p>)}
   {tab==="Overview"&&(stats?<section className={card}>
     <div className="flex flex-wrap justify-between gap-2"><h2 className="text-xl font-bold">This month · Lagos</h2><span className="text-cyan-200">{p.sales?"Sales enabled":"Complimentary preview"}</span></div>
     <div className={grid}>{Object.entries({Collections:ngn(stats.gross),"Gateway fees":ngn(stats.fees),"Recorded expenses":ngn(stats.costs),"Cash after fees and expenses":ngn(stats.net),"Active passes":stats.active,"Pending payments":stats.pending,"New sets metered":stats.sets,"AI calls":stats.calls,"Failed AI calls":stats.failed}).map(([k,v])=><div key={k} className="rounded-2xl border border-slate-700 bg-slate-950 p-4"><div className="text-xs text-slate-300">{k}</div><strong className="text-2xl">{String(v)}</strong></div>)}</div>
     <p className="text-sm text-slate-300">Subscription cash flow only. Record actual invoices in Costs. Passes may cover future months.</p>
     {p.standard>0&&<p>Break-even estimate · {Math.ceil(Math.max(0,-stats.net)/p.standard)} more standard passes to cover recorded costs this month, before future fees or discounts.</p>}
     <h3 className="font-semibold">AI spending · estimated and reserved</h3>
     {([["Today",stats.daily,p.daily_usd],["Month",stats.monthly,p.monthly_usd]] as const).map(([k,n,cap])=>{
       const ratio=cap?Number(n)/Number(cap):0
       const alert=[100,90,75,50].find(level=>ratio*100>=level)
       return <div key={k}>{k} · ${Number(n).toFixed(4)} / ${cap} {alert&&<strong className="text-amber-300"> · {alert}% threshold reached</strong>}<progress className="block h-3 w-full accent-cyan-400" value={Math.min(1,ratio)} max={1}/></div>
     })}
     <a className="inline-block text-cyan-200 underline" href="/admin/unibix/analytics">Open app analytics</a>
   </section>:<p>Figures unavailable. Refresh to retry.</p>)}
   {tab==="Activation"&&<>
    <div className={grid}>{Object.entries(switches).map(([k,label])=>{
      const live=!!p[k],locked=!live&&(gates()[k]===false||(k==="ai_meter"&&!p.daily_usd))
      return <form key={k} className={card} action={save}>{key}
       <input type="hidden" name="feature" value={k}/><input type="hidden" name="enabled" value={String(!live)}/>
       <span className={live?"text-emerald-300":"text-amber-200"}>{live?"On":locked?"Unavailable":"Off"}</span>
       <h3 className="text-lg font-bold">{k==="sales"?"Plus subscriptions":label}</h3>
       {k==="sales"&&<p>KoraPay · {ngn(p.standard)} for {p.months} months. Starting sales starts trial periods and CBT limits. Pausing restores preview without resetting trials.</p>}
       {k==="rentals"&&<p>Also enable accommodation in Feature controls. Intake and staff verification still apply.</p>}
       {locked?<p>{k==="ai_meter"?"Set AI budgets in Pricing & limits first.":k==="rewards"?"Requires a connected rewarded ad provider.":"Device replacement checks are pending."}</p>:<>
       {k==="sales"&&!live&&<label className="block">Type ACTIVATE to start sales<input className={input} name="confirm" required pattern="ACTIVATE"/></label>}
       <button className={action} name="op" value="switch">{live?"Pause":"Enable"} {k==="sales"?"subscriptions":label}</button></>}
      </form>
    })}</div>
    <div className="flex flex-wrap gap-4 text-cyan-200 underline"><a href="/admin?section=ads">Ad Studio</a><a href="/admin/unibix/weekly-cbt">Weekly challenge</a><a href="/admin/unibix/housing">Housing approvals</a></div>
   </>}
   {tab==="Students"&&<form className={card} action={save}>{key}
     <h2 className="text-xl font-bold">Adjust student access</h2>
     <p>Manual grants only. Paid and sponsored passes are protected. Credits reset at midnight in Lagos.</p>
     <input name="ticket" type="hidden" value={crypto.randomUUID()}/>
     <label className="block">Verified account email<input required type="email" name="email" className={input}/></label>
     <label className="block">Adjustment<select className={input} name="operation" required defaultValue=""><option value="" disabled>Choose adjustment</option><option value="grant">Grant Plus · 1–180 days</option><option value="revoke">End manual grant</option><option value="credit" disabled={!p.ai_meter}>Add AI credit pairs · 1–10</option><option value="clear">Clear today’s manual credits</option></select></label>
     <label className="block">Days or pairs of credits (ignored for removals)<input name="units" defaultValue="1" type="number" min="1" max="180" className={input}/></label>
     <label className="block">Audit reason<input name="reason" required minLength={4} maxLength={300} className={input}/></label>
     <button className={action} name="op" value="adjust">Apply adjustment</button>
   </form>}
   {tab==="Access"&&<form action={save} className={card}>{key}
     <h2 className="text-xl font-bold">Semester pass</h2>
     <div className={grid}>{Object.entries(fields).map(([k,v])=><label key={k} className="text-sm">{v}<input required className={input} name={k} type="number" min={k==="basic_chapters"?1:0} max={k==="basic_chapters"?100:undefined} step={k.endsWith("usd")?"0.01":"1"} defaultValue={p[k]??(k==="basic_chapters"?2:undefined)}/></label>)}</div>
     <p>Price changes apply to future purchases. Allowances apply to current access when sales are enabled. Basic online chapters apply per guide (1–100); Plus, trial and offline guides remain complete. Keep Plus limits at least as high as Basic. AI metering requires positive daily and monthly budgets.</p>
     <button className={action} name="op" value="policy">Save access settings</button>
   </form>}
   {tab==="Departments"&&<form action={save} className={card}>{key}
     <h2 className="text-xl font-bold">Create a voluntary invitation</h2>
     <label className="block">Department and level<input name="department" required className={input}/></label>
     <label className="block">Verified representative’s account ID<input name="rep" required className={input}/></label>
     <label className="block">Approved sponsored seats · use zero for invitations only<input type="number" min="0" max="10000" name="seats" required defaultValue="0" className={input}/></label>
     <p className="text-sm text-slate-300">Draft quotes per student · 50 × ₦3,000 · 100 × ₦2,500 · 300 × ₦2,000 · 500 × ₦1,800 · 1,000 × ₦1,500. Seats grant access without collecting payment.</p>
     <button className={action} name="op" value="group">Create invitation</button>
   </form>}
   {tab==="Costs"&&<form action={save} className={card}>{key}
     <label className="block">Invoice or expense<input className={input} name="label" required/></label>
     <div className={grid}><label>Season<select className={input} name="season">{["Admissions","Accommodation","Semester","Revision","Exams","Holiday"].map(s=><option key={s}>{s}</option>)}</select></label>
     <label>Amount in naira<input className={input} name="amount" type="number" step="0.01" min="0.01" required/></label>
     <label>Paid on<input className={input} name="date" type="date" required/></label></div>
     <button className={action} name="op" value="cost">Record expense</button>
   </form>}
   {list?.error?<p role="alert">Couldn’t load records.</p>:list?.data?.length===0?<p>No entries here yet.</p>:list?.data?.map(row=><article className={card+" break-words"} key={row.id||row.ref}>
     {tab==="Payments"&&<><p>{row.kind} · {ngn(row.amount)} · {row.status}</p><code className="break-all text-xs">{row.ref}</code>
       <p className="text-sm text-slate-300">Opened {new Date(row.created_at).toLocaleString("en-GB",{timeZone:"Africa/Lagos"})} WAT · {row.status==="paid"?"Fee "+ngn(row.fee/100)+" · Net "+ngn(row.amount-row.fee/100):"Excluded from collections"}</p>
       {row.status==="pending"&&<form action={save}>{key}<input type="hidden" name="ref" value={row.ref}/><button className={action} name="op" value="verify">Recheck with KoraPay</button></form>}</>}
     {tab==="Departments"&&<><p>{row.department} · {row.plus_invites?.[0]?.count} joined · {row.seats} funded seats</p>
       <a className="block break-all text-cyan-200" href={"/plus?group="+row.id}>https://tobixfuoye.com.ng/plus?group={row.id}</a>
       <form action={save}>{key}<input type="hidden" name="group" value={row.id}/><input type="hidden" name="active" value={String(!row.active)}/><button name="op" value="toggle" className={action}>{row.active?"Close":"Reopen"} invitation</button></form></>}
     {tab==="Costs"&&<p>{row.label} · {row.season} · {row.paid_on} · {ngn(row.amount_ngn)}</p>}
     {tab==="Audit"&&<><p>{row.action} · {row.created_at}</p><p className="break-all text-xs">{JSON.stringify(row.detail)}</p></>}
     {tab==="Rentals"&&<>
       <h3 className="text-lg font-bold">{row.accommodations?.name} · {row.mode} · {row.status}</h3>
       <p>Request {row.id}</p>
       {!p.rentals&&<p className="text-amber-200">Managed enquiries are paused. <a className="underline" href="/admin/unibix/activation">Review activation</a></p>}
       {conversations?.data?.filter(m=>m.visit===row.id).reverse().map(m=><p key={m.id} className={m.internal?"text-amber-200":"text-slate-200"}>{m.internal?"Private staff note":m.staff?"Tobix":"Student"} — {m.message}</p>)}
       <form action={save} className="space-y-2">{key}<input type="hidden" name="visit" value={row.id}/><textarea className={input} aria-label="Reply" placeholder="Message or internal note" name="message" required maxLength={1200}/>
         <label className="block"><input type="checkbox" name="internal"/> Private staff note</label>
         <button className={action} name="op" value="message">Save message</button>
       </form>
       <form action={save} className="space-y-3">{key}<input type="hidden" name="visit" value={row.id}/>
         <select className={input} aria-label="Next step" name="next" required defaultValue=""><option disabled value="">Choose next step</option>
           {row.status==="checking"&&<option value="available">Agent confirmed availability</option>}
           {row.status==="inspection"&&<option value="inspected">Inspection completed</option>}
           {row.status==="approved"&&<option value="held">Agent confirmed exclusive hold</option>}
           <option value="unavailable">No longer available</option><option value="closed">Close enquiry</option>
         </select>
         {row.status==="inspection"&&<input className={input} name="price" placeholder="Listed annual rent before fees (₦)" type="number" min="1"/>}
         {row.status==="approved"&&<input className={input} name="hours" placeholder="Confirmed hold in hours" type="number" min="1" max="48"/>}
         <textarea className={input} name="note" placeholder={row.status==="inspection"?"Inspection summary visible to student":"Internal confirmation record"}/>
         <button disabled={!p.rentals} className={action+" disabled:opacity-40"} name="op" value="visit">Update enquiry</button>
       </form>
     </>}
   </article>)}
   {source&&<nav className="flex gap-4">{offset>0&&<a href={path+"?tab="+tab+"&offset="+(offset-20)}>Previous</a>}{list?.data?.length===20&&<a href={path+"?tab="+tab+"&offset="+(offset+20)}>Next</a>}</nav>}
 </div>
}
