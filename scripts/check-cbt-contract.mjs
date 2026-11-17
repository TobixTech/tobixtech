// Static regression checks only. Run staging RPC and browser tests separately.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const root = process.cwd()
const read = path => readFileSync(join(root,path),"utf8")
const routes = {
  start:"app/exam-practice/start/[examSetId]/page.tsx",
  test:"app/exam-practice/test/[attemptId]/page.tsx",
  result:"app/exam-practice/result/[attemptId]/page.tsx",
  review:"app/exam-practice/review/[attemptId]/page.tsx",
  bookmarks:"app/exam-practice/bookmarks/page.tsx",
  attempts:"app/exam-practice/attempts/page.tsx",
  courses:"app/exam-practice/course/[courseId]/page.tsx",
}
for (const [name,path] of Object.entries(routes)) {
  assert.ok(read(path).length>100, `Missing ${name} page`)
}
const phase1 = read("supabase/migrations/20261117000000_cbt_phase1_foundation.sql")
const phase2 = read("supabase/migrations/20261117000002_cbt_attempt_resume.sql")
const phase5 = read("supabase/migrations/20261117000003_cbt_student_library.sql")
const test=read(routes.test)
const review=read(routes.review)
const catalog=read("lib/cbt/catalog.ts")

for (const rpc of [
  "cbt_start_attempt","cbt_save_answer","cbt_submit_attempt",
  "cbt_get_attempt_questions","cbt_get_attempt_result",
  "cbt_get_attempt_review","cbt_toggle_bookmark",
]) {
  assert.match(phase1,new RegExp(`function public\\.${rpc}\\(`))
}
assert.match(phase2,/function public\.cbt_get_attempt_state\(/)
for(const rpc of ["cbt_get_bookmarks","cbt_get_recent_attempts"]){
  assert.match(phase5,new RegExp(`function public\\.${rpc}\\(`))
}
assert.match(test,/cbt_get_attempt_state/)
assert.match(test,/cbt_save_answer/)
assert.match(test,/cbt_submit_attempt/)
assert.match(test,/confirmedAnswersRef/)
assert.match(test,/readQueue\(attemptId\)/)
assert.match(review,/cbt_get_attempt_review/)
assert.match(review,/cbt_toggle_bookmark/)
assert.match(catalog, /\.eq\("publish_status","published"\)/)
assert.match(catalog, /!sets\.data\?\.length/)
for (const [name,path] of Object.entries(routes)) {
  const source=read(path)
  assert.doesNotMatch(source,/SUPABASE_SERVICE_ROLE_KEY|correct_option_id\s*[:=]\s*["']/, `Review ${name}: possible answer/key leak`)
}
console.log("CBT static contract checks passed. Staging integration tests are still required.")
