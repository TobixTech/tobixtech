import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const read = (path) => readFileSync(path, "utf8")
const classic = read("app/exam-practice/[id]/exam-attempt-client.tsx")
const newTest = read("app/exam-practice/test/[attemptId]/page.tsx")
const history = read("app/exam-practice/attempts/page.tsx")
const historyApi = read("app/api/exam-practice/history/route.ts")
const classicPage = read("app/exam-practice/[id]/page.tsx")
const studyCatalog = read("lib/exam-practice.ts")
const start = read("app/exam-practice/start/[examSetId]/page.tsx")

const split=classic.indexOf(") : currentQuestion ? (")
const uni=classic.slice(classic.indexOf(") : unibix && currentQuestion ? ("),split)
const checks=[
  ["both UniBix submit buttons confirm", uni.includes("?requestManualSubmit():jump") && uni.includes("onClick={requestManualSubmit}")],
  ["manual classic submit uses confirmation", classic.includes("onClick={requestManualSubmit}") && classic.includes("showSubmitConfirmation") && classic.includes("confirmManualSubmit")],
  ["both classic submit buttons confirm", (classic.slice(split).match(/onClick=\{requestManualSubmit\}/g) || []).length===2],
  ["classic auto-timeout still submits", classic.includes("secondsLeft === 0") && classic.includes("void submitAttempt(attemptId, answers)")],
  ["new CBT manual submit has confirmation", newTest.includes("onClick={()=>setConfirmSubmit(true)}") && newTest.includes('role="alertdialog"')],
  ["new CBT submission still uses server RPC", newTest.includes("cbt_submit_attempt")],
  ["history uses actual student modal", history.includes("<EmailGateModal") && history.includes("setShowProfileModal(true)")],
  ["history has no admin login link", !history.includes("/auth/login")],
  ["new CBT pages have no admin login link", !start.includes("/auth/login") && !newTest.includes("/auth/login")],
  ["student profile is not mislabeled Supabase auth", history.includes("does not create that session")],
  ["history API checks question availability", historyApi.includes("available:") && historyApi.includes("counts.get(attempt.exam_id)")],
  ["history does not link unavailable exams", history.includes("item.available") && history.includes("unavailableReason")],
  ["empty published exam has helpful page", classicPage.includes("This exam has no questions available") && classicPage.includes("My CBT attempts")],
  ["study library hides actually empty exams", studyCatalog.includes('practice_questions!practice_questions_exam_id_fkey(count)') && studyCatalog.includes("return count > 0 ? [{ ...exam, total_questions: count }] : []")],
]
for (const [name,good] of checks) {
  assert.ok(good, `Missing CBT requirement: ${name}`)
  console.log(`PASS ${name}`)
}
console.log("Static regression checks passed. A staging/browser test is still required.")
