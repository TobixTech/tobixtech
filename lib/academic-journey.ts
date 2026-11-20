import "server-only"
import { createServiceClient } from "@/lib/supabase/service"

export type AcademicPracticeSet = {
  id: string
  title: string
  durationMinutes: number
  questionCount: number
  examType: string
  isFrozen: boolean
  legacy?: boolean
}
export type AcademicOffering = {
  id: string
  code: string
  title: string
  level: number
  semester: "first" | "second"
  units: number | null
  courseType: "required" | "elective"
  verificationStatus: "unverified" | "reviewed" | "verified"
  sourceUrl: string | null
  sets: AcademicPracticeSet[]
  topics?: string[]
}

/**
 * Course-centric lookup:
 * 1. Fetch the department's actual offerings (no guessing missing curricula).
 * 2. Resolve shared canonical course IDs.
 * 3. Fetch only published exam sets linked to those IDs.
 * 4. Exclude sets from the wrong semester; return frozen sets as visible but closed.
 * Query cost remains bounded in batches regardless of the number of departments.
 */
export async function getDepartmentAcademicJourney(departmentId: string): Promise<{
  offerings: AcademicOffering[]
  configured: boolean
}> {
  const db = createServiceClient()
  const { data: offerings, error } = await db
    .from("academic_course_offerings")
    .select("id,course_id,level,semester,units,course_type,verification_status,source_url")
    .eq("department_id", departmentId)
    .eq("curriculum_version", "current")
    .order("level").order("semester")

  // Live site currently stores 631 entries in academic_course_catalog,
  // while the newer cbt_* tables are not yet installed. Use the existing
  // verified metadata without fabricating missing curricula.
  async function loadLegacy(): Promise<{offerings:AcademicOffering[];configured:boolean}> {
    const {data:department,error:deptError}=await db.from("departments")
      .select("name").eq("id",departmentId).maybeSingle()
    if(deptError || !department) return {offerings:[],configured:false}
    const {data:catalog,error:catalogError}=await db.from("academic_course_catalog")
      .select("id,course_code,course_title,level,semester,credit_units,requirement_status,verification_status,source_url")
      .ilike("department",department.name)
    if(catalogError) return {offerings:[],configured:false}
    const {data:topics,error:topicsError}=await db.from("academic_course_topics")
      .select("course_id,title").in("course_id",(catalog??[]).map(row=>row.id))
      .order("position",{ascending:true})
    if(topicsError) return {offerings:[],configured:false}
    const topicsByCourse=new Map<string,string[]>()
    for(const t of topics??[]){
      const entries=topicsByCourse.get(t.course_id)??[]
      if(!entries.includes(t.title)) entries.push(t.title)
      topicsByCourse.set(t.course_id,entries)
    }
    const {data:exams,error:examError}=await db.from("practice_exams")
      .select("id,title,department,course_code,subject,semester,level,duration_minutes,is_frozen")
      .eq("published",true)
    if(examError) return {offerings:[],configured:false}
    const {data:practiceLinks,error:linkError}=await db.from("academic_practice_links")
      .select("catalog_course_id,exam_id").in("catalog_course_id",(catalog??[]).map(row=>row.id))
    if(linkError && linkError.code!=="42P01") return {offerings:[],configured:false}
    const linkedSets=new Map<string,Set<string>>()
    for(const link of practiceLinks??[]){
      const ids=linkedSets.get(link.catalog_course_id)??new Set<string>()
      ids.add(link.exam_id);linkedSets.set(link.catalog_course_id,ids)
    }
    const examIds=(exams??[]).map(exam=>exam.id)
    const counts=new Map<string,number>()
    for(let i=0;i<examIds.length;i+=100) {
      const {data:questions,error:qError}=await db.from("practice_questions")
        .select("exam_id").in("exam_id",examIds.slice(i,i+100))
      if(qError) return {offerings:[],configured:false}
      for(const q of questions??[]) counts.set(q.exam_id,(counts.get(q.exam_id)??0)+1)
    }
    const norm=(value:string|null|undefined)=>String(value??"").toLowerCase().replace(/[^a-z0-9]/g,"")
    const clean=(value:string|null|undefined)=>String(value??"").trim().replace(/\\s+/g," ").toLowerCase()
    const normalizeSemester=(value:string|null|undefined)=> {
      const s=clean(value)
      return s==="first"||s==="1"||s==="first semester"?"first":s==="second"||s==="2"||s==="second semester"?"second":null
    }
    const allCatalog=(catalog??[]).filter(row=>normalizeSemester(row.semester))
    const out:AcademicOffering[]=allCatalog.map(row=>{
      const courseCode=norm(row.course_code)
      const semester=normalizeSemester(row.semester)!
      const title=clean(row.course_title)
      const level=Number(row.level)
      // Shared GST/etc sets are eligible regardless of owning department
      // only when code, semester, level and exact normalized title all agree.
      // Never conflate unrelated subjects solely by a reused code.
      const matching=(exams??[]).filter(exam=>{
        if(practiceLinks) return (linkedSets.get(row.id)?.has(exam.id)??false) && (counts.get(exam.id)??0)>0
        const sameCode=norm(exam.course_code||exam.subject)===courseCode
        const sameSemester=normalizeSemester(exam.semester)===semester
        const sameLevel=Number(String(exam.level).replace(/[^0-9]/g,""))===level
        const sameTitle=clean(exam.subject)===title
        return sameCode&&sameSemester&&sameLevel&&sameTitle&&(counts.get(exam.id)??0)>0
      })
      const unique=new Map(matching.map(exam=>[exam.id,{
        id:exam.id,title:exam.title,durationMinutes:exam.duration_minutes,
        questionCount:counts.get(exam.id)??0,examType:"timed",
        isFrozen:exam.is_frozen,legacy:true,
      }]))
      return {id:row.id,code:row.course_code,title:row.course_title,
        level,semester,units:row.credit_units,
        courseType:row.requirement_status==="elective"?"elective":"required",
        verificationStatus:(["verified","reviewed"].includes(row.verification_status)
          ?row.verification_status:"unverified") as AcademicOffering["verificationStatus"],
        sourceUrl:row.source_url,sets:[...unique.values()],topics:topicsByCourse.get(row.id)??[]}
    })
    return {offerings:out.sort((a,b)=>a.level-b.level||a.semester.localeCompare(b.semester)||a.code.localeCompare(b.code)),configured:true}
  }
  if (error) return loadLegacy()

  if (!offerings?.length) return loadLegacy()

  const courseIds = [...new Set(offerings.map(row => row.course_id))]
  const [{ data: courses, error: courseError }, { data: links, error: linkError }] = await Promise.all([
    db.from("academic_courses")
      .select("id,code,title")
      .in("id", courseIds),
    db.from("academic_cbt_set_links")
      .select("course_id,exam_set_id")
      .in("course_id", courseIds),
  ])
  if (courseError || linkError) {
    console.warn("Academic journey course mapping incomplete")
    return loadLegacy()
  }

  const courseMap = new Map((courses ?? []).map(course => [course.id,course]))
  const setIds = [...new Set((links ?? []).map(link => link.exam_set_id))]
  const setRows: Array<{
    id:string;title:string;duration_minutes:number;exam_type:string;
    semester:string;is_frozen:boolean;publish_status:string
  }> = []
  const questionCounts = new Map<string,number>()
  // PostgREST .in URL size limit: chunk any growing catalog rather than one huge request.
  for (let i = 0; i < setIds.length; i += 100) {
    const batch = setIds.slice(i,i+100)
    const { data, error: setError } = await db.from("cbt_exam_sets")
      .select("id,title,duration_minutes,exam_type,semester,is_frozen,publish_status")
      .in("id",batch).eq("publish_status","published")
    if (setError) throw new Error("Unable to load academic practice sets")
    setRows.push(...(data ?? []))
    const { data: questions, error: countError } = await db.from("cbt_questions")
      .select("exam_set_id").in("exam_set_id", batch)
    if (countError) throw new Error("Unable to count academic practice questions")
    for (const q of questions ?? [])
      questionCounts.set(q.exam_set_id,(questionCounts.get(q.exam_set_id) ?? 0)+1)
  }

  const setsById = new Map(setRows.map(set => [set.id,set]))
  const linksByCourse = new Map<string,string[]>()
  for (const link of links ?? [])
    linksByCourse.set(link.course_id,[...(linksByCourse.get(link.course_id)??[]),link.exam_set_id])

  const result: AcademicOffering[] = []
  for (const offering of offerings) {
    const course = courseMap.get(offering.course_id)
    if (!course) continue
    const sets = (linksByCourse.get(course.id)??[])
      .map(id => setsById.get(id))
      .filter((set): set is (typeof setRows)[number] => Boolean(set))
      .filter(set => set.semester === offering.semester && (questionCounts.get(set.id)??0)>0)
      .map(set => ({
        id:set.id,title:set.title,durationMinutes:set.duration_minutes,
        examType:set.exam_type,isFrozen:set.is_frozen,
        questionCount:questionCounts.get(set.id)??0,
      }))
      .sort((a,b)=>a.title.localeCompare(b.title))
    result.push({
      id:offering.id,code:course.code,title:course.title,
      level:offering.level,semester:offering.semester as "first" | "second",
      units:offering.units,courseType:offering.course_type as "required" | "elective",
      verificationStatus:offering.verification_status as AcademicOffering["verificationStatus"],
      sourceUrl:offering.source_url,sets,
    })
  }
  result.sort((a,b)=>a.level-b.level || a.semester.localeCompare(b.semester) || a.code.localeCompare(b.code))
  return { offerings:result,configured:true }
}
