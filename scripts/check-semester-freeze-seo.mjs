// Source-level contract checks; run from repo root with node scripts/check-semester-freeze-seo.mjs
// These are not substitutes for migrations on a staging database and browser tests.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const read=(path)=>readFileSync(path,"utf8")
const migration=read("supabase/migrations/20261118000002_semester_exam_freeze.sql")
const classicStart=read("app/api/exam-practice/[id]/attempt/route.ts")
const classicPage=read("app/exam-practice/[id]/page.tsx")
const newStart=read("app/exam-practice/start/[examSetId]/page.tsx")
const admin=read("app/api/admin/exam-freeze/route.ts")
const adminPanel=read("app/admin/semester-freeze-tab.tsx")
const adminIndex=read("app/admin/page.tsx")
const study=read("app/exam-practice/exam-practice-client.tsx")
const course=read("app/exam-practice/course/[courseId]/page.tsx")
const sitemap=read("app/sitemap.ts")
const robots=read("app/robots.ts")
const landing=read("app/exam-practice/exams/[id]/page.tsx")
const setLanding=read("app/exam-practice/sets/[id]/page.tsx")
const checks=[
 ["migration adds freeze flags for both engines",migration.includes("public.practice_exams")&&migration.includes("public.cbt_exam_sets")&&migration.includes("is_frozen")],
 ["migration checks for missing new CBT tables",migration.includes("to_regclass('public.cbt_exam_sets')")],
 ["database trigger blocks frozen classic inserts",migration.includes("before insert on public.exam_attempts")&&migration.includes("e.is_frozen = true")],
 ["new CBT RPC blocks frozen starts",migration.includes("if v_set.is_frozen then raise exception")],
 ["legacy start blocks new attempts",classicStart.includes('code:"EXAM_FROZEN"')&&classicStart.includes("if(exam.is_frozen)")],
 ["legacy resumes remain possible",classicStart.indexOf("if(ongoing)return")<classicStart.indexOf("if(exam.is_frozen)")],
 ["classic frozen page does not render exam player",classicPage.indexOf("if(exam.is_frozen)")<classicPage.indexOf("<ExamAttemptClient")],
 ["new CBT start guard",newStart.includes("if(exam.is_frozen)")&&newStart.includes("FrozenExamNotice")],
 ["role-protected admin endpoint",admin.includes("requireCbtAdmin")&&admin.includes('body.action==="bulk"')],
 ["admin has controls for both engines and bulk first/second semester",adminPanel.includes("Freeze {which}")&&adminPanel.includes("Open {which}")&&adminPanel.includes('setEngine("cbt")')],
 ["admin navigation includes semester freeze",adminIndex.includes('tab === "semester_freeze"') ],
 ["published cards have frozen states",study.includes("FrozenExamOverlay")&&study.includes("Frozen · View details")],
 ["course sets have frozen states",course.includes("FrozenExamBadge")&&course.includes("Frozen · Exam details")],
 ["individual SEO pages use canonical metadata",landing.includes("alternates:{canonical:url}")&&setLanding.includes("alternates:{canonical:url}")],
 ["public pages do not expose answer keys",!landing.includes("correct_option")&&!setLanding.includes("correct_option")],
 ["dynamic sitemap includes public exam, course and set URLs",sitemap.includes("classicExamRoutes")&&sitemap.includes("studyCourseRoutes")&&sitemap.includes("setRoutes")],
 ["robots no longer blanket-blocks exam landings",!robots.includes('    "/exam-practice/",')&&robots.includes('    "/exam-practice/exams/",')],
 ["student test/result paths still restricted",robots.includes('    "/exam-practice/test/",')&&robots.includes('    "/exam-practice/result/",')],
]
for(const [name,pass] of checks){assert.ok(pass,"Missing freeze/SEO contract: "+name);console.log("PASS",name)}
console.log("Static contract checks complete. Run staging and SEO URL tests before production.")
