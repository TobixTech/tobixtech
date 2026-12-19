import type { createServiceClient } from "@/lib/supabase/service"
import { officialSchool } from "./identity"
import { catalogueSearch } from "./catalogue-search"
import { publishedExamGuideLinks, type ExamGuideLink } from "@/lib/cbt/companion-guide-links"

const pageSize=30
const searchPattern=/^[\p{L}\p{N} &'.-]*$/u
export function parseExamCatalogueQuery(input:Record<string,unknown>){
  const {search="",department="",level="",semester="",sort="newest",offset=0}=input
  if(typeof search!=="string"||search.length>75||!searchPattern.test(search)||typeof department!=="string"||department.length>75||!searchPattern.test(department)||
    typeof level!=="string"||level!==""&&!/^[1-6]00$/.test(level)||typeof semester!=="string"||!["","first","second"].includes(semester)||
    typeof sort!=="string"||!["newest","course","questions"].includes(sort)||typeof offset!=="number"||!Number.isSafeInteger(offset)||offset<0||offset%pageSize!==0||offset>30000)return null
  return {search:search.trim(),department:department.trim(),level,semester,sort,offset}
}
export async function examCataloguePage(db:ReturnType<typeof createServiceClient>,input:Record<string,unknown>){
  const query=parseExamCatalogueQuery(input)
  if(!query)return null
  let request=db.from("practice_exams").select("id,title,course_code,is_frozen,department,level,semester,total_questions,duration_minutes")
    .eq("school",officialSchool).eq("published",true).gte("total_questions",1)
  if(query.level)request=request.in("level",[query.level,query.level+" Level"])
  if(query.semester)request=request.eq("semester",query.semester)
  if(query.department)request=request.ilike("department","%"+query.department+"%")
  if(query.search){
    const expression=catalogueSearch(query.search)
    if(!expression)return { rows:[], nextOffset:null }
    request=request.or(expression)
  }
  if(query.sort==="course")request=request.order("course_code",{ascending:true,nullsFirst:false}).order("title",{ascending:true})
  else if(query.sort==="questions")request=request.order("total_questions",{ascending:false})
  else request=request.order("created_at",{ascending:false})
  const {data,error}=await request.order("id").range(query.offset,query.offset+pageSize)
  if(error)throw error
  const pageRows=(data??[]).slice(0,pageSize)
  const guides=await publishedExamGuideLinks(db,pageRows.map(row=>row.id)).catch(()=>new Map<string,ExamGuideLink[]>())
  const rows=pageRows.map(row=>({
    id:row.id,title:row.title,code:row.course_code||"CBT",frozen:row.is_frozen===true,
    visual:false, // The attempt route verifies question figures and returns the approved web fallback.
    level:String(row.level??"").replace(/ Level$/i,""),semester:row.semester??"",department:row.department??"",
    questions:row.total_questions,minutes:row.duration_minutes??0,
    studyGuides:(guides.get(row.id)??[]).map(({id,title})=>({id,title})),
  }))
  return {rows,nextOffset:(data?.length??0)>pageSize?query.offset+pageSize:null}
}
