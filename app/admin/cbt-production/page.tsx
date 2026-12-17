import GeminiKey from "./GeminiKey"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { notFound } from "next/navigation"
import { revalidatePath } from "next/cache"

async function admin(){
  const {data:{user},error}=await (await createClient()).auth.getUser()
  if(error || !user || !(user.app_metadata?.role==="admin" || user.app_metadata?.is_admin===true)) notFound()
  return createServiceClient()
}
async function change(form:FormData){
  "use server"
  const db=await admin()
  const op=String(form.get("op"))
  const id=String(form.get("id"))
  if(op==="queue"){
    const lane=String(form.get("lane")),slot=Number(form.get("slot"))
    const {data:c}=await db.from("academic_course_catalog").select("*").eq("id",id).eq("verification_status","verified").single()
    const [first,second]=lane==="0900"?[6,9]:[30,45]
    if(!c || !(slot<=first?c.level===100:slot<=second?c.level===200:[300,400].includes(c.level))) throw Error("Course or level mismatch")
    const topics=JSON.parse(String(form.get("topics")))
    if(!Array.isArray(topics)||topics.length!==10||new Set(topics.map(t=>t.name)).size!==10||
      topics.some(t=>typeof t.name!=="string"||!t.name.trim()||typeof t.url!=="string"||!t.url.startsWith("https://")||
      typeof t.evidence!=="string"||t.evidence.length<300||t.evidence.length>5000))throw Error("Check public sources")
    const {error}=await db.from("cbt_jobs").insert({day:String(form.get("day")),lane,slot,course:id,code:c.course_code,
      department:c.department,scope:[c.course_code,c.course_title,c.level,c.semester].join("|").toLowerCase().trim(),
      brief:{topics:topics.map(({name,url,evidence})=>({name,url,evidence}))}})
    if(error)throw Error("Check for duplicate course or slot")
  }else{
    if(!["pause","retry"].includes(op))throw Error("Invalid action")
    const pause=op==="pause"
    const {data,error}=await db.from("cbt_jobs").update({status:pause?"paused":"queued",lease:null,failures:0,due:new Date().toISOString()})
      .eq("id",id).in("status",pause?["queued","working"]:["blocked","paused"]).select("id").single()
    if(error||!data)throw Error("Refresh job status")
  }
  revalidatePath("/admin/cbt-production")
}
export default async function Production(){
  const db=await admin()
  const {data,error}=await db.from("cbt_jobs").select("id,day,lane,slot,code,department,status,failures,due,issue,chapters").order("day",{ascending:false}).order("lane").order("slot").limit(120)
  if(error)throw Error("Production queue unavailable")
  return <main className="mx-auto max-w-5xl p-6 space-y-6">
    <h1 className="text-3xl font-bold">CBT production</h1>
    <GeminiKey/>
    <p>Latest 120 jobs · Lagos release dates · {data.filter(j=>j.status==="review").length} awaiting review</p>
    <details className="rounded-xl border p-4"><summary>Queue a verified course</summary>
    <form action={change} className="grid gap-3 py-4 [&_input]:p-2 [&_input]:bg-transparent [&_input]:border">
      <input required name="day" type="date" aria-label="Release date"/>
      <select name="lane" className="bg-transparent"><option value="0900">09:00</option><option value="0920">09:20</option></select>
      <input required name="slot" type="number" min="1" max="50" placeholder="Slot in level order"/>
      <input required name="id" placeholder="Verified catalogue UUID"/>
      <label>Ten public topics as JSON. Only public academic excerpts may be sent to providers.</label>
      <textarea required name="topics" rows={6} className="border bg-transparent" placeholder='[{"name":"…","url":"https://…","evidence":"300–5000 characters"}]'/>
      <button className="rounded-lg bg-cyan-400 p-3 text-black" name="op" value="queue">Queue for drafting</button>
    </form></details>
    {data.map(j=><form action={change} key={j.id} className="rounded-xl border p-4 space-y-2">
      <input type="hidden" name="id" value={j.id}/>
      <strong>{j.code} · {j.department}</strong><p>{j.day} / {j.lane} / slot {j.slot} · {j.status}</p>
      <progress className="w-full accent-cyan-400" value={j.chapters} max={10}/>
      <p>{j.chapters}/10 chapters · {j.failures} consecutive failures {j.issue}</p>
      {["queued","working","blocked","paused"].includes(j.status)&&<button className="underline" name="op" value={["paused","blocked"].includes(j.status)?"retry":"pause"}>{["paused","blocked"].includes(j.status)?"Resume":"Pause"}</button>}
    </form>)}
  </main>
}
