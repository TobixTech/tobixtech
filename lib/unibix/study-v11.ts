import "server-only"
import type { createServiceClient } from "@/lib/supabase/service"
import { findBundledStudyGuide } from "@/lib/cbt/bundled-study-guides"
import { loadManagedStudyGuide } from "@/lib/cbt/published-study-pairs"
import { catalogueSearch } from "./catalogue-search"
import { officialSchool,uidPattern } from "./identity"

type Database=ReturnType<typeof createServiceClient>
type Params=Record<string,unknown>
type StudyAction="guide-list"|"guide"|"guide-page"
const slugPattern=/^[a-z0-9][a-z0-9-]{0,219}$/
const guidePath="/study-resources/guides/"
const origins=["","https://tobixfuoye.com.ng","https://www.tobixfuoye.com.ng"]
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers})
const fail=(status:number)=>reply({error:"Could not load the study guide."},status)
const pageSize=25

function guideSlug(value:unknown){
  if(typeof value!=="string")return null
  const prefix=origins.map(origin=>origin+guidePath).find(prefix=>value.startsWith(prefix))
  if(!prefix)return null
  const slug=value.slice(prefix.length)
  return slugPattern.test(slug)?slug:null
}
function card(row:{id:string;title:unknown;course_code:unknown;description:unknown;resource_url:unknown}){
  const slug=guideSlug(row.resource_url)
  if(!slug||!uidPattern.test(row.id)||typeof row.title!=="string"||!row.title.trim())return null
  return {slug,item:{id:row.id,title:row.title.trim().slice(0,200),code:typeof row.course_code==="string"&&row.course_code.trim()?row.course_code.trim().slice(0,30):"Study",
    summary:typeof row.description==="string"?row.description.trim().slice(0,600):""}}
}
function publishedGuides(db:Database){
  return db.from("student_resources").select("id,title,course_code,description,resource_url")
    .eq("is_published",true).eq("school",officialSchool).eq("file_type","study_guide")
}
export async function guideApi(db:Database,action:StudyAction,payload:Params,owner?:string):Promise<Response>{
 if(action==="guide-list"||action==="guide-page"){
  const page=action==="guide-page"
  const offset=page?(payload.p_offset??0):0
  if(typeof offset!=="number"||!Number.isSafeInteger(offset)||offset<0||offset>10_000)return fail(400)
  const search=page?payload.p_search??"":""
  if(typeof search!=="string"||search.length>80)return fail(400)
  const expression=catalogueSearch(search)
  if(search.trim()&&!expression)return reply({items:[],nextOffset:null})
  // Unlike an exam-to-guide join, this includes individually published guides.
  let query=publishedGuides(db)
  if(expression)query=query.or(expression)
  const {data,error}=await query.order("created_at",{ascending:false}).order("id",{ascending:false})
   .range(offset,offset+(page?pageSize:49))
  if(error)throw error
  const rows=data??[]
  const items=rows.slice(0,page?pageSize:50).flatMap(row=>{
    const result=card(row)
    return result?[result.item]:[]
  })
  if(!page)return reply(items)
  const nextOffset=rows.length>pageSize&&offset+pageSize<=10_000?offset+pageSize:null
  return reply({items,nextOffset})
 }
 const id=payload.p_id
 if(typeof id!=="string"||!(uidPattern.test(id)||slugPattern.test(id)))return fail(400)
 const query=publishedGuides(db)
 const {data,error}=await (uidPattern.test(id)?query.eq("id",id):query.in("resource_url",origins.map(origin=>origin+guidePath+id)))
   .order("id",{ascending:true}).limit(1).maybeSingle()
 if(error)throw error
 if(!data)return fail(404)
 const result=card(data)
 if(!result)return fail(404)
 const {item,slug}=result
 const managed=await loadManagedStudyGuide(slug)
 // An unpublished/invalid managed guide must never fall through to old bundled content.
 const guide=managed.registered?managed.guide:findBundledStudyGuide(slug)?.guide
 if(!guide)return fail(404)
 const sections: ReadonlyArray<{
   topic:string; lesson:string; example:string; detail?:readonly string[];
   check?:{prompt:string;answer:string};
 }> = guide.sections
 const chapters=sections.map(({topic,lesson,example,detail,check})=>({
   title:topic.trim().slice(0,200),
   body:[lesson,...(detail??[]),example,
     ...(check?["Check yourself: "+check.prompt,"Answer: "+check.answer]:[])].join("\n\n"),
 }))
 // Never claim a download succeeded with partial/truncated course content.
 if(!chapters.length||chapters.length>100||chapters.some(c=>!c.title||!c.body.trim()||c.body.length>20_000)||chapters.reduce((n,c)=>n+c.title.length+c.body.length,0)>180_000)return fail(422)
 // Existing offline clients expect complete packs. Only truncate an explicit online preview.
 if(payload.onlinePreview===true&&process.env.UNIBIX_CENTRE_ENABLED==="1"){
   const limit=await (await import("@/lib/revenue/core")).chapters(owner)
   if(limit!==null&&limit<chapters.length)return reply({...item,id,chapters:chapters.slice(0,limit),limited:true})
 }
 return reply({...item,id,chapters})
}
