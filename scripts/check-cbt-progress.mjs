// Run with Node 22+: node --experimental-strip-types scripts/check-cbt-progress.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { shuffleQuestionsForAttempt } from "../lib/cbt/attempt-order.ts"

const source=path=>readFileSync(path,"utf8")
const before=Array.from({length:50},(_,i)=>({id:`q${String(i).padStart(3,"0")}`,optionId:`opt${i}`}))
const a="b0906e89-069f-40a9-811b-01a8ad6ba890"
const b="15367e46-5fe7-41eb-b8cd-c8a6a63df017"
const first=shuffleQuestionsForAttempt(before,a)
const again=shuffleQuestionsForAttempt([...before].reverse(),a)
const second=shuffleQuestionsForAttempt(before,b)
assert.deepEqual(first.map(x=>x.id),again.map(x=>x.id),"refresh/reordering changes position")
assert.notDeepEqual(first.map(x=>x.id),second.map(x=>x.id),"two attempts have same order")
assert.deepEqual(new Set(first.map(x=>x.id)),new Set(before.map(x=>x.id)),"lost or added questions")
assert.deepEqual(new Map(first.map(x=>[x.id,x.optionId])),new Map(before.map(x=>[x.id,x.optionId])),"answer identities were modified")
assert.deepEqual(shuffleQuestionsForAttempt([],a),[])
assert.equal(shuffleQuestionsForAttempt([{id:"alone"}],a).length,1)
console.log("PASS deterministic per-attempt shuffle, stable after refresh, no missing questions or mutated answer IDs")

const classic=source("app/exam-practice/[id]/exam-attempt-client.tsx")
const test=source("app/exam-practice/test/[attemptId]/page.tsx")
const review=source("app/exam-practice/review/[attemptId]/page.tsx")
const profile=source("components/student-profile-control.tsx")
const hub=source("app/exam-practice/exam-practice-client.tsx")
const progressApi=source("app/api/exam-practice/progress/route.ts")
const progressPage=source("app/exam-practice/progress/page.tsx")
const checks=[
["classic test uses shuffled order for navigation and review",classic.includes("orderedQuestions[activeIndex]")&&(classic.match(/orderedQuestions.map/g)||[]).length>=2],
["new test uses stable shuffled order",test.includes("setQuestions(shuffleQuestionsForAttempt(list,attemptId))")],
["new review follows matching shuffled order",review.includes("shuffleQuestionsForAttempt(")],
["new test restores question position",test.includes("positionKey(attemptId)")&&test.includes("setIndex(Number.isInteger")],
["profile links to personal progress",profile.includes('href="/exam-practice/progress"')],
["study hub exposes progress dashboard",hub.includes('href="/exam-practice/progress"')],
["progress API is scoped by profile id",progressApi.includes('.eq("profile_id", profile.id)')],
["progress API does not return answer keys",!progressApi.includes("correct_option")],
["progress uses only saved score data",progressApi.includes('.from("exam_attempts")') && progressApi.includes('.from("exam_answers")')],
["progress displays score trend and topic insights",progressPage.includes("Score journey")&&progressPage.includes("Topics to revisit")],
["progress displays empty states and milestones",progressPage.includes("No previous exam records yet")&&progressPage.includes("Learning milestones")],
["progress uses the real student registration modal",progressPage.includes('<EmailGateModal context="exam"')],
]
for(const [name,pass] of checks){assert.ok(pass,`Missing requirement: ${name}`);console.log("PASS",name)}
console.log("CBT progress and shuffle checks completed. Live browser/staging verification is still required.")
