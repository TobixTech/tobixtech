// Guards the agreed classic CBT behavior in code reviews.
// Source-level checks only. They do not substitute for a real staging database test.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const read=path=>readFileSync(path,"utf8")
const api=read("app/api/exam-practice/[id]/attempt/route.ts")
const client=read("app/exam-practice/[id]/exam-attempt-client.tsx")
const resume=read("app/api/exam-practice/[id]/attempt/resume/route.ts")
const cards=read("app/exam-practice/exam-practice-client.tsx")
const saved=read("app/exam-practice/bookmarks/page.tsx")
const history=read("app/exam-practice/attempts/page.tsx")
const historyApi=read("app/api/exam-practice/history/route.ts")
const storage=read("lib/cbt/legacy-attempt-storage.ts")

const checks=[
  ["private POST resume endpoint",resume.includes("export async function POST(")&&resume.includes('eq("profile_id",profile.id)')],
  ["server save endpoint",api.includes("export async function PUT(")&&api.includes("exam_answers")],
  ["no correct answers returned before submission",resume.includes('if(attempt.status==="in_progress") return NextResponse.json({')&&resume.includes("answers,server_now")],
  ["duplicate attempts avoided",api.includes('eq("status","in_progress").order("started_at"')],
  ["deadline enforced for writes",api.includes("Date.now()>deadline")],
  ["late answers only from server",api.includes("submittedAnswers=Object.fromEntries(")],
  ["clearing answers removes saved rows",api.includes('delete().eq("attempt_id",attemptId)')],
  ["resume uses server start timer",client.includes("new Date(startedAt).getTime()+exam.duration_minutes*60_000")],
  ["resume after refresh",client.includes("readClassicDraft(")&&client.includes("setAttemptId(body.attempt.id)")&&client.includes("/attempt/resume")],
  ["autosave queued after selections",client.includes("window.setTimeout(()=>{void flushAnswers()},wait)")],
  ["offline autosave retry",client.includes('window.addEventListener("online",retry)')],
  ["exam bookmark on cards",cards.includes("toggleSavedExam(")&&cards.includes("savedExamIds.includes(exam.id)")],
  ["classic review bookmarking",client.includes("toggleSavedReviewQuestion(")],
  ["saved page works without new CBT RPC",saved.includes("getSavedExams()")&&saved.includes("getSavedReviewQuestions()")],
  ["classic attempts appear in history",history.includes("/api/exam-practice/history")&&historyApi.includes("profile_id")],
  ["browser storage states device-only",storage.includes("localStorage")],
]
for (const [name,passed] of checks){
  assert.ok(passed, `Missing CBT contract: ${name}`)
  console.log(`PASS ${name}`)
}
console.log("Classic CBT source contract checks passed. Run staging end-to-end tests before release.")
