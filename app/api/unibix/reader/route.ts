import { listPublishedStudentResources } from "@/lib/student-resources"
import { findBundledStudyGuide } from "@/lib/cbt/bundled-study-guides"
import { loadManagedStudyGuide } from "@/lib/cbt/published-study-pairs"
export const dynamic="force-dynamic"
const missing=()=>Response.json({error:"Guide unavailable"},{status:404})
export async function GET(req:Request){
 const slug=new URL(req.url).searchParams.get("slug")
 if(slug!==null&&!/^[a-z0-9][a-z0-9-]{0,219}$/.test(slug))return missing()
 try{
   const guides=(await listPublishedStudentResources()).flatMap(r=>{
     const match=/^(?:https:\/\/tobixfuoye\.com\.ng)?\/study-resources\/guides\/([a-z0-9][a-z0-9-]{0,219})\/?$/.exec(r.resource_url)
     return match?[{slug:match[1],code:r.course_code,title:r.title}]:[]
   })
   if(slug===null)return Response.json(guides,{headers:{"Cache-Control":"public, max-age=60"}})
   if(!guides.some(g=>g.slug===slug))return missing()
   const managed=await loadManagedStudyGuide(slug)
   const guide=managed.registered?managed.guide:findBundledStudyGuide(slug)?.guide
   if(!guide?.sections?.length)return missing()
   const sections=guide.sections.map(s=>({topic:s.topic,lesson:s.lesson,example:s.example,detail:"detail" in s?s.detail:[]}))
   return Response.json({slug,code:guide.code,title:guide.title,sections})
 }catch{return Response.json({error:"Try again"},{status:503})}
}
