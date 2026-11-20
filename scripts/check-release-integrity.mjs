// Repository invariant checks for the public TobixFuoye release.
// These checks catch accidental replacement with older site versions.
// Changing an invariant intentionally requires updating this contract in review.
import assert from "node:assert/strict"
import {readFileSync,existsSync} from "node:fs"
import {join} from "node:path"

const root=process.cwd()
const checks=[
 ["app/about/page.tsx",["Built by a student.","Built for students.","What guides us"]],
 ["app/page.tsx",["home-hero-enter"]],
 ["app/admin/ad-studio.tsx",["saveAdsterra","runtimeForm"]],
 ["components/ads/adsterra-unit.tsx",["AdsterraUnit","Advertisement"]],
 ["lib/ads/studio.ts",["d7ab6b03d24f7263cac544832732d64f","ADSTERRA_NATIVE"]],
 ["app/exam-practice/[id]/exam-attempt-client.tsx",["shuffleQuestionsForAttempt","orderedQuestions","exam_intro","exam_review"]],
 ["app/exam-practice/exam-practice-client.tsx",["exam_catalog_secondary","is_frozen"]],
 ["app/admin/site-maintenance-tab.tsx",["SiteMaintenanceTab","Page development controls"]],
 ["app/api/admin/site-maintenance/route.ts",["hasTrustedAdminRole"]],
 ["middleware.ts",["bypassMaintenance","selectMaintenanceRule"]],
 ["app/api/exam-practice/revision/route.ts",["GET","POST"]],
 ["app/study-resources/revision/page.tsx",["revision"]],
 ["lib/academic-journey.ts",["academic"]],
]
let problems=0
for(const [file,required] of checks){
 const pathname=join(root,file)
 if(!existsSync(pathname)){console.error("MISSING",file);problems++;continue}
 const text=readFileSync(pathname,"utf8")
 for(const marker of required)if(!text.includes(marker)){console.error("MISSING FEATURE",file,marker);problems++}
}
assert.equal(problems,0,`Release integrity failed: ${problems} missing feature markers`)
console.log(`Release integrity verified: ${checks.length} critical source files`)
