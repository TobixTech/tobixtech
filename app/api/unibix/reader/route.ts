import {publicData} from "@/lib/cbt/public-cache"
import { createServiceClient } from "@/lib/supabase/service"
import { findBundledStudyGuide } from "@/lib/cbt/bundled-study-guides"
import { loadManagedStudyGuide } from "@/lib/cbt/published-study-pairs"
export const dynamic="force-dynamic"
const missing=()=>Response.json({error:"Guide unavailable"},{status:404})
export async function GET(req:Request){
 const slug=new URL(req.url).searchParams.get("slug")
 if(slug!==null&&!/^[a-z0-9][a-z0-9-]{0,219}$/.test(slug))return missing()
 try{
   const value=await publicData<unknown>(slug===null?"guides":`guide/${slug}`,async()=>{
   const db=createServiceClient()
   const resources:{course_code:string|null,title:string,resource_url:string}[]=[]
   for(let start=0;;start+=500){
     let query=db.from("student_resources").select("course_code,title,resource_url").eq("is_published",true)
     if(slug){
       const path="/study-resources/guides/"+slug
       query=query.in("resource_url",[path,path+"/"].flatMap(url=>[url,"https://tobixfuoye.com.ng"+url]))
     }
     const {data,error}=await query.order("created_at",{ascending:false}).order("id").range(start,start+499)
     if(error)throw error
     resources.push(...data)
     if(slug||data.length<500)break
   }
   const guides=resources.flatMap(r=>{
     const match=/^(?:https:\/\/tobixfuoye\.com\.ng)?\/study-resources\/guides\/([a-z0-9][a-z0-9-]{0,219})\/?$/.exec(r.resource_url)
     return match?[{slug:match[1],code:r.course_code,title:r.title}]:[]
   })
   if(slug===null)return guides
   if(!guides.some(g=>g.slug===slug))return null
   const managed=await loadManagedStudyGuide(slug)
   const guide=managed.registered?managed.guide:findBundledStudyGuide(slug)?.guide
   if(!guide?.sections?.length)return null
   const sections=guide.sections.map(s=>({topic:s.topic,lesson:s.lesson,example:s.example,detail:"detail" in s?s.detail:[]}))
   return {slug,code:guide.code,title:guide.title,sections}
   })
   if(slug&&value&&process.env.UNIBIX_CENTRE_ENABLED==="1"){
     const {chapters,student}=await import("@/lib/revenue/core")
     const limit=await chapters((await student())?.userId)
     const guide=value as {sections:unknown[]}
     return Response.json(limit===null?guide:{...guide,sections:guide.sections.slice(0,limit),limited:guide.sections.length>limit},{headers:{"Cache-Control":"private, no-store"}})
   }
   return value===null?missing():Response.json(value,{headers:{"Cache-Control":"public, max-age=0, must-revalidate"}})
 }catch{return Response.json({error:"Try again"},{status:503})}
}
