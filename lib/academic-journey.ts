import "server-only"
import { createServiceClient } from "@/lib/supabase/service"

export type AcademicPracticeSet = {
  id: string
  title: string
  durationMinutes: number
  questionCount: number
  examType: string
  isFrozen: boolean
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

  // The feature is disabled gracefully until the reviewed SQL migration is applied.
  if (error) {
    console.warn("Academic journey lookup unavailable:", error.code)
    return { offerings: [], configured: false }
  }
  if (!offerings?.length) return { offerings: [], configured: true }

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
    return { offerings: [], configured: false }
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
