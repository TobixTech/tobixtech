import "server-only"
import type { createServiceClient } from "@/lib/supabase/service"
import { examReading } from "./exam-reading"
import { findBundledStudyGuide } from "./bundled-study-guides"

type Db = ReturnType<typeof createServiceClient>
type Pair = { exam_id: string; resource_id: string; slug: string }
type Resource = { id: string; title: string | null; resource_url: string | null }
export type ExamGuideLink = { id: string; path: string; title: string }
const officialSchool = "Federal University Oye-Ekiti (FUOYE)"
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const GUIDE = /^\/study-resources\/guides\/([a-z0-9][a-z0-9-]{0,219})$/
const origins = ["", "https://tobixfuoye.com.ng", "https://www.tobixfuoye.com.ng"]
function localPath(value: string) {
  const path = value.replace(/^https:\/\/(?:www\.)?tobixfuoye\.com\.ng(?=\/)/, "")
  return GUIDE.test(path) ? path : null
}

export async function publishedExamGuideLinks(db: Db, examIds: readonly string[]): Promise<Map<string, ExamGuideLink[]>> {
  const ids = [...new Set(examIds.filter(id => UUID.test(id)))].slice(0, 30)
  const output = new Map<string, ExamGuideLink[]>()
  if (!ids.length) return output

  // Callers already restrict these exam IDs to their published catalogue. Including
  // even unpublished pair registrations prevents fallback to retired legacy links.
  const { data: pairs, error } = await db.from("learning_publication_pairs")
    .select("exam_id,resource_id,slug").in("exam_id", ids)
  if (error) return output
  const pairRows: Pair[] = pairs ?? []
  const managed = new Map<string, Pair>(pairRows.map(row => [row.exam_id, row]))
  const registeredPaths = new Set(pairRows.map(row => "/study-resources/guides/" + row.slug))
  const managedIds = [...new Set(pairRows.map(row => row.resource_id))]
  const legacyPaths = [...new Set(ids.filter(id => !managed.has(id))
    .flatMap(id => (examReading[id] ?? []).filter(path => GUIDE.test(path) && !registeredPaths.has(path))))]

  const publishedRows = () => db.from("student_resources").select("id,title,resource_url")
    .eq("school", officialSchool).eq("file_type", "study_guide").eq("is_published", true)
  const [paired, legacy, legacyRegistrations] = await Promise.all([
    managedIds.length ? publishedRows().in("id", managedIds) : Promise.resolve({data:[],error:null}),
    legacyPaths.length ? publishedRows().in("resource_url", legacyPaths.flatMap(path => origins.map(origin => origin + path)))
      : Promise.resolve({data:[],error:null}),
    legacyPaths.length ? db.from("learning_publication_pairs").select("slug")
      .in("slug", legacyPaths.map(path => path.slice("/study-resources/guides/".length))) : Promise.resolve({data:[],error:null}),
  ])
  const pairedRows: Resource[] = paired.error ? [] : paired.data ?? []
  const byId = new Map<string, Resource>(pairedRows.map(row => [row.id, row]))
  const byPath = new Map<string, ExamGuideLink | null>()
  const blocked = new Set((legacyRegistrations.data ?? []).map(row => "/study-resources/guides/" + row.slug))
  const legacyRows: Resource[] = legacy.error || legacyRegistrations.error ? [] : legacy.data ?? []
  for (const row of legacyRows) {
    const path = typeof row.resource_url === "string" ? localPath(row.resource_url) : null
    if (!path || blocked.has(path) || !UUID.test(row.id) || !row.title?.trim()) continue
    const slug = GUIDE.exec(path)?.[1]
    if (!slug || !findBundledStudyGuide(slug)) continue
    // Ambiguous duplicate rows should not select a reader by arbitrary row order.
    byPath.set(path, byPath.has(path) ? null : { id: row.id, path, title: row.title.trim() })
  }
  for (const id of ids) {
    const pair = managed.get(id)
    if (pair) {
      const row = byId.get(pair.resource_id)
      const path = typeof row?.resource_url === "string" ? localPath(row.resource_url) : null
      if (path && path === "/study-resources/guides/" + pair.slug && row && UUID.test(row.id) && row.title?.trim())
        output.set(id, [{ id: row.id, path, title: row.title.trim() }])
    } else {
      const matches = [...new Set(examReading[id] ?? [])].flatMap(path => {
        const match = byPath.get(path)
        return match ? [match] : []
      })
      if (matches.length) output.set(id, matches)
    }
  }
  return output
}
