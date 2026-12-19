import "server-only"
import { createServiceClient } from "@/lib/supabase/service"
import { officialSchool } from "@/lib/unibix/identity"
import { requireUniBixAdmin } from "./admin-access"
import { OfflinePracticeCoverage, type CourseCoverage } from "./offline-practice-coverage"

const pageSize = 500
const normalizeCode = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, "")

async function coverage() {
  const db = createServiceClient()
  const [courses, packs] = await Promise.all([
    collect(async (from, to) => db.from("practice_exams").select("course_code")
      .eq("school", officialSchool).eq("published", true).gt("total_questions", 0)
      .not("course_code", "is", null).order("id").range(from, to)),
    collect(async (from, to) => db.from("unibix_offline_practice_packs")
      .select("course_code,title,question_count,is_published")
      .eq("provenance", "independently-authored-offline-practice").order("id").range(from, to)),
  ])
  const rows = new Map<string, CourseCoverage>()
  for (const { course_code } of courses) {
    if (typeof course_code !== "string") continue
    const key = normalizeCode(course_code)
    if (key && !rows.has(key)) rows.set(key, { code: key, online: true, published: [], drafts: [] })
  }
  for (const pack of packs) {
    if (typeof pack.course_code !== "string") continue
    const key = normalizeCode(pack.course_code)
    if (!key) continue
    const course = rows.get(key) ?? { code: key, online: false, published: [], drafts: [] }
    const item = { title: pack.title, questionCount: pack.question_count }
    if (pack.is_published) course.published.push(item)
    else course.drafts.push(item)
    rows.set(key, course)
  }
  return [...rows.values()].sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }))
}

async function collect<T>(load: (from: number, to: number) => Promise<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = []
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await load(from, from + pageSize - 1)
    if (error || !data) throw new Error("Offline coverage unavailable")
    rows.push(...data)
    if (data.length < pageSize) return rows
  }
}

export async function OfflinePracticePanel() {
  await requireUniBixAdmin()
  const data = await coverage().catch(() => null)
  return data ? <OfflinePracticeCoverage courses={data} enabled={process.env.UNIBIX_OFFLINE_CBT_ENABLED === "1"}/>
    : <p role="alert" className="rounded-xl border border-amber-300/30 bg-amber-300/10 p-4 text-amber-100">Couldn’t load offline practice coverage. Reload this page to try again.</p>
}
