// Lightweight regression checks for the premium Study experience.
// These supplement, but do not replace, a Next.js build and browser QA.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
const read=path=>readFileSync(path,"utf8")
const home=read("app/exam-practice/exam-practice-client.tsx")
const hero=read("app/exam-practice/study-hero.tsx")
const resources=read("app/study-resources/study-resources-client.tsx")
const coursePage=read("app/exam-practice/course/[courseId]/page.tsx")
const start=read("app/exam-practice/start/[examSetId]/page.tsx")
const result=read("app/exam-practice/result/[attemptId]/page.tsx")
const nav=read("components/navigation.tsx")
const css=read("app/exam-practice/study-motion.css")
const attemptHistory=read("app/exam-practice/attempts/page.tsx")
const legacyExam=read("app/exam-practice/[id]/page.tsx")

const required=[
  ["existing published exam library",home.includes("fetchExams")&&home.includes("shownExams = filteredExams.slice(0, limit)")&&home.includes("shownExams.map")&&home.includes("shownExams.length < filteredExams.length")],
  ["original search and filters",["FilterSelect","changeSchool","resetFilters"].every(x=>home.includes(x))],
  ["single exam library with compatible links",home.includes('id="exam-library"')&&home.includes('id="cbt-pathways"')&&!home.includes("CoursePathways")],
  ["featured published exam, not invented",hero.includes("featured: PracticeExam | null")],
  ["course links in Study Resources",resources.includes("/exam-practice/course/")],
  ["legacy exam remains accessible",coursePage.includes("/exam-practice/${set.id}")],
  ["start test through Supabase RPC",start.includes("cbt_start_attempt")],
  ["past question forces exam mode",start.includes('p_mode:isPast?"exam":mode')],
  ["result owner-scoped RPC",result.includes("cbt_get_attempt_result")],
  ["result review action",result.includes("/exam-practice/review/")],
  ["CBT link in top nav",/name:\s*"Practice CBT",\s*href:\s*"\/exam-practice"/.test(nav)],
  ["no nav during test",nav.includes('pathname.startsWith("/exam-practice/test/")')],
  ["motion accessibility",css.includes("prefers-reduced-motion:reduce")],
  ["no new fake metrics",!hero.includes("students helped")&&!hero.includes("pass rate")],
  ["server-side course catalog read",coursePage.includes("loadCourseDirectory()")],
  ["attempts route exists and handles missing auth",attemptHistory.includes("My CBT attempts")&&attemptHistory.includes("signed_out")],
  ["attempts route handles missing CBT RPC",attemptHistory.includes("unavailable")&&attemptHistory.includes("cbt_get_recent_attempts")],
  ["legacy exam rejects invalid UUID before database call",legacyExam.includes("test(id)")&&legacyExam.indexOf("test(id)")<legacyExam.indexOf("createServiceClient()")],
  ["dropdown is short and scrollable",home.includes("max-h-[min(17rem,43dvh)]")&&home.includes("overflow-y-auto")],
  ["long department list is searchable",home.includes("Search \\${label.toLowerCase()}")||home.includes("type=\"search\"")],
]
for (const [name,passed] of required) {
  assert.ok(passed, `Study check failed: ${name}`)
  console.log(`PASS: ${name}`)
}
console.log("Static UI contract checks passed. Run visual QA, build and staging tests separately.")
