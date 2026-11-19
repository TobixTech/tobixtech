/**
 * Run server-side with SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY set.
 * Reads FUOYE department pages and writes an offline review manifest only.
 * Do not automatically publish unreviewed data or scrape private LMS assignments.
 */
import { createClient } from "@supabase/supabase-js"
import { writeFile } from "node:fs/promises"

const url=process.env.SUPABASE_URL
const secret=process.env.SUPABASE_SERVICE_ROLE_KEY
if(!url||!secret)throw new Error("Server-only Supabase configuration required")
const db=createClient(url,secret,{auth:{persistSession:false}})
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/-+$/,"")
const clean=s=>s.replace(/&nbsp;|&#160;/gi," ").replace(/&amp;/gi,"&").replace(/&#39;|&apos;/gi,"'").replace(/&quot;/gi,'"').replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim()
const years={one:100,two:200,three:300,four:400,five:500,six:600}
function parse(html) {
 const start=html.search(/Program(?:me)?\s+Courses|Core\s+Required\s+Courses/i)
 if(start<0)return []
 const cutoff=html.slice(start).search(/Dept\.\s*Contact\s*Info|Quick\s*Link/i)
 const section=html.slice(start,cutoff>0?start+cutoff:undefined)
 const lines=section.replace(/<\/tr\s*>/gi,"\n").replace(/<\/(?:p|div|h[1-6]|table|li)\s*>/gi,"\n").replace(/<br\s*\/?>/gi,"\n").split("\n").map(clean)
 let level=0,semester=""
 const rows=[]
 for(const line of lines){
  const year=line.match(/Year\s+(One|Two|Three|Four|Five|Six)|\b([1-6]00)\s*Level/i)
  if(year){level=year[2]?Number(year[2]):years[year[1].toLowerCase()];semester="";continue}
  if(/(?:first|1st)\s+semester/i.test(line)){semester="first";continue}
  if(/(?:second|2nd)\s+semester/i.test(line)){semester="second";continue}
  if(!level||!semester||/^(?:course|s\/n|total|students)/i.test(line))continue
  const m=line.replace(/^\d{1,3}\s+(?=[A-Z]{2,}[- ]?\d{3})/,"").match(/^((?:FUOYE[- ]?)?[A-Z]{2,}(?:[- ][A-Z]{2,})?[- ]?\d{3}[A-Z]?)\s+(.+?)\s+(\d(?:\.\d)?)\s*(?:[CRE])?$/i)
  if(!m)continue
  const units=Number(m[3]);if(units>8)continue
  rows.push({level,semester,course_code:m[1].toUpperCase().replace(/^([A-Z]+)(\d)/,"$1 $2"),course_title:m[2],credit_units:units})
 }
 return [...new Map(rows.map(r=>[r.level+"|"+r.semester+"|"+r.course_code,r])).values()]
}
const {data,error}=await db.from("departments").select("name").order("name").limit(150)
if(error)throw error
const report=[]
for(const d of data||[]){
 const source_url="https://fuoye.edu.ng/rt-department/department-of-"+slug(d.name)+"/"
 try{
  const response=await fetch(source_url,{signal:AbortSignal.timeout(15000),headers:{"User-Agent":"TobixFuoye Curriculum Review (+https://tobixfuoye.com.ng)"}})
  if(!response.ok){report.push({department:d.name,source_url,status:"source_unavailable",http:response.status});continue}
  const rows=parse(await response.text())
  report.push({department:d.name,source_url,status:rows.length>=5?"needs_human_review":"needs_manual_extraction",rows})
 }catch(e){report.push({department:d.name,source_url,status:"fetch_error",error:String(e).slice(0,140)})}
 await new Promise(resolve=>setTimeout(resolve,500))
}
await writeFile("fuoye-curriculum-review.json",JSON.stringify({generated_at:new Date().toISOString(),report},null,2))
console.log("Review manifest written. No database records changed. Departments:",report.length)
