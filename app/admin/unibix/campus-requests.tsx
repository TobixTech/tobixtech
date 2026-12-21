import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { createServiceClient } from "@/lib/supabase/service"
import { requireUniBixAdmin } from "./admin-access"

const path="/admin/unibix/campus-requests"
const button="inline-flex min-h-11 items-center rounded-xl border border-cyan-500/40 px-4 text-sm font-semibold text-cyan-100 hover:bg-cyan-200/10"

async function review(form:FormData){
  "use server"
  await requireUniBixAdmin()
  const id=String(form.get("id"))
  const count=Number(form.get("count"))
  if(!/^[0-9a-f-]{36}$/i.test(id)||!Number.isSafeInteger(count)) return
  const {error}=await createServiceClient().from("unibix_campus_requests").update({reviewed:true}).eq("id",id).eq("requests",count)
  if(error) redirect(path+"?error=1")
  revalidatePath(path)
}

export default async function CampusRequests({query}:{query:Promise<Record<string,string|string[]|undefined>>}){
  await requireUniBixAdmin()
  const params=await query
  const page=Math.max(1,Math.min(100000,parseInt(String(params.page),10)||1))
  const reviewed=params.view==="reviewed",failed=params.error==="1"
  const start=((page||1)-1)*20
  const {data,error,count}=await createServiceClient().from("unibix_campus_requests")
    .select("id,university,state,requests,last_requested",{count:"exact"}).eq("reviewed",!!reviewed)
    .order("last_requested",{ascending:false}).order("id").range(start,start+19)
  const url=path+"?view="+(reviewed?"reviewed":"new")
  return <section className="space-y-4">
    <nav className="flex flex-wrap items-center gap-3">
      <a href={path} className={button+(!reviewed?" bg-cyan-400/20":"")}>New</a>
      <a href={path+"?view=reviewed"} className={button+(reviewed?" bg-cyan-400/20":"")}>Reviewed</a>
      <a href={url+"&page="+(page||1)} className="ml-auto py-3 text-sm text-cyan-200">Refresh</a>
    </nav>
    {failed && <p role="alert">Couldn’t update this request. Please try again.</p>}
    {error ? <p role="alert">Inbox unavailable. Please refresh.</p> : <>
      <p className="text-sm text-slate-300">{count} university listings · Matching requests are grouped by name and state. New activity reopens a reviewed listing.</p>
      {!data.length && <p className="rounded-xl border border-slate-700 p-6">No {reviewed?"reviewed":"new"} requests here.</p>}
      {data.map(row=><article key={row.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-700 bg-slate-900 p-5">
        <div className="min-w-0 flex-1 basis-60">
          <p className="text-sm font-semibold text-cyan-200">{row.state} · {row.requests} {row.requests===1?"request":"requests"}</p>
          <h2 className="my-1 break-words text-lg font-semibold">{row.university}</h2>
          <p className="text-sm text-slate-300">Latest · {new Date(row.last_requested).toLocaleString("en-GB",{timeZone:"Africa/Lagos",dateStyle:"medium",timeStyle:"short"})} WAT</p>
        </div>
        {!reviewed && <form action={review}>
          <input type="hidden" name="id" value={row.id}/><input type="hidden" name="count" value={row.requests}/>
          <button className={button}>Mark reviewed</button>
        </form>}
      </article>)}
      <div className="flex gap-3">
        {start>0 && <a className={button} href={url+"&page="+start/20}>Previous</a>}
        {start+20<(count||0) && <a className={button} href={url+"&page="+(start/20+2)}>Next</a>}
      </div>
    </>}
  </section>
}
