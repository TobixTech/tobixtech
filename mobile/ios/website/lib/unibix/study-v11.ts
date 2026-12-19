import "server-only"
import type { createServiceClient } from "@/lib/supabase/service"
import { loadManagedStudyGuide } from "@/lib/cbt/published-study-pairs"
import { officialSchool,uidPattern } from "./identity"

type Database=ReturnType<typeof createServiceClient>
type Params=Record<string,unknown>
type StudyAction="guide-list"|"guide"|"guide-page"
const slugPattern=/^[a-z0-9](?:[a-z0-9-]{0,88}[a-z0-9])?$/
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers})
const fail=(status:number)=>reply({error:"Could not load the study guide."},status)
const pick=<T,>(v:T|T[]|null|undefined):T|null|undefined=>Array.isArray(v)?v[0]:v
const pageSize=25

function validResourceUrl(value:unknown,slug:string){
  const path="/study-resources/guides/"+slug
  return value===path||value==="https://tobixfuoye.com.ng"+path||value==="https://www.tobixfuoye.com.ng"+path
}
function card(row:{resource_id:string;slug:string;resource:unknown}){
  const r=pick(row.resource) as {title?:unknown;course_code?:unknown;description?:unknown;resource_url?:unknown}|null
  if(!r||!uidPattern.test(row.resource_id)||!slugPattern.test(row.slug)||!validResourceUrl(r.resource_url,row.slug)||typeof r.title!=="string"||!r.title.trim())return null
  return {id:row.resource_id,title:r.title.trim().slice(0,200),code:typeof r.course_code==="string"&&r.course_code.trim()?r.course_code.trim().slice(0,30):"Study",
    summary:typeof r.description==="string"?r.description.trim().slice(0,600):""}
}
export async function guideApi(db:Database,action:StudyAction,payload:Params):Promise<Response>{
 if(action==="guide-list"||action==="guide-page"){
  const page=action==="guide-page"
  const offset=page?(payload.p_offset??0):0
  if(typeof offset!=="number"||!Number.isSafeInteger(offset)||offset<0||offset>10_000)return fail(400)
  const search=page?payload.p_search??"":""
  if(typeof search!=="string"||search.length>80)return fail(400)
  // Keep PostgREST OR grammar out of user input. The server owns the operators and wildcards.
  const tokens=search.trim().replace(/[^\p{L}\p{N} -]/gu," ").trim().split(/\s+/).filter(Boolean)
  if(search.trim()&&!tokens.length)return reply({items:[],nextOffset:null})
  let query=db.from("learning_publication_pairs")
   .select("resource_id,slug,resource:student_resources!inner(title,course_code,description,resource_url)")
   .eq("resource.is_published",true).eq("resource.school",officialSchool)
   .eq("resource.file_type","study_guide")
  if(tokens.length){
   const split=tokens.join("%")
   const compactCode=/^([a-z-]{2,12})(\d{2,4})$/i.exec(tokens.join(""))
   const code=compactCode?compactCode[1]+"%"+compactCode[2]:split
   query=query.or(`course_code.ilike.%${code}%,title.ilike.%${split}%`,{referencedTable:"resource"})
  }
  const {data,error}=await query.order("created_at",{ascending:false}).order("resource_id",{ascending:false})
   .range(offset,offset+(page?pageSize:49))
  if(error)throw error
  const rows=data??[]
  const items=rows.slice(0,page?pageSize:50).map(card).filter((v):v is NonNullable<typeof v>=>v!==null)
  if(!page)return reply(items)
  const nextOffset=rows.length>pageSize&&offset+pageSize<=10_000?offset+pageSize:null
  return reply({items,nextOffset})
 }
 const id=payload.p_id
 if(typeof id!=="string"||!(uidPattern.test(id)||slugPattern.test(id)))return fail(400)
 const byId=uidPattern.test(id)
 const {data,error}=await db.from("learning_publication_pairs")
  .select("resource_id,slug,resource:student_resources!inner(title,course_code,description,resource_url)")
  .eq(byId?"resource_id":"slug",id).eq("resource.is_published",true)
  .eq("resource.school",officialSchool).eq("resource.file_type","study_guide").maybeSingle()
 if(error)throw error
 if(!data)return fail(404)
 const item=card(data)
 if(!item)return fail(404)
 const loaded=await loadManagedStudyGuide(data.slug)
 if(!loaded.registered||!loaded.guide)return fail(404)
 const chapters=loaded.guide.sections.map(s=>({title:s.topic.trim().slice(0,200),body:[s.lesson,...(s.detail??[]),s.example,
   ...(s.check?["Check yourself: "+s.check.prompt,"Answer: "+s.check.answer]:[])].join("\n\n")}))
 // Never claim a download succeeded with partial/truncated course content.
 if(!chapters.length||chapters.length>100||chapters.some(c=>!c.title||!c.body.trim()||c.body.length>20_000)||chapters.reduce((n,c)=>n+c.title.length+c.body.length,0)>180_000)return fail(422)
 // UUID respects 1.0. Slug requests remain compatible with any earlier online/deep link.
 return reply({...item,id,chapters})
}
