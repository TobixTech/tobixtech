// Lightweight regression checks for the premium Study experience.
// These supplement, but do not replace, a Next.js build and browser QA.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
const read=path=>readFileSync(path,"utf8")
const home=read("app/exam-practice/exam-practice-client.tsx")
const hero=read("app/exam-practice/study-hero.tsx")
const courses=read("app/exam-practice/course-pathways.tsx")
const page=read("app/exam-practice/page.tsx")
const coursePage=read("app/exam-practice/course/[courseId]/page.tsx")
const start=read("app/exam-practice/start/[examSetId]/page.tsx")
const result=read("app/exam-practice/result/[attemptId]/page.tsx")
const nav=read("components/navigation.tsx")
const css=read("app/exam-practice/study-motion.css")

const required=[
  ["existing published exam library",home.includes("fetchExams")&&home.includes("filteredExams.map")],
  ["original search and filters",["FilterSelect","changeSchool","resetFilters"].every(x=>home.includes(x))],
  ["new course pathways",home.includes("<CoursePathways courses={courses} />")],
  ["featured published exam, not invented",hero.includes("featured: PracticeExam | null")],
  ["visible real course links",courses.includes("/exam-practice/course/")],
  ["legacy exam remains accessible",coursePage.includes("/exam-practice/${set.id}")],
  ["start test through Supabase RPC",start.includes("cbt_start_attempt")],
  ["past question forces exam mode",start.includes('p_mode:isPast?"exam":mode')],
  ["result owner-scoped RPC",result.includes("cbt_get_attempt_result")],
  ["result review action",result.includes("/exam-practice/review/")],
  ["study top nav",nav.includes('{ name: "Study", href: "/exam-practice" }')],
  ["no nav during test",nav.includes('pathname.startsWith("/exam-practice/test/")')],
  ["motion accessibility",css.includes("prefers-reduced-motion:reduce")],
  ["no new fake metrics",!hero.includes("students helped")&&!hero.includes("pass rate")],
  ["server-side catalog read",page.includes("loadCbtCatalog()")],
]
for (const [name,passed] of required) {
  assert.ok(passed, `Study check failed: ${name}`)
  console.log(`PASS: ${name}`)
}
console.log("Static UI contract checks passed. Run visual QA, build and staging tests separately.")
