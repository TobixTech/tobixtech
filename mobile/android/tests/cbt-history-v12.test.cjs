const {test}=require("node:test")
const assert=require("node:assert/strict")
const fs=require("node:fs")
const path=require("node:path")
const ts=require("typescript")
const uid="11223344-5678-4abc-9def-112233445566",exam="12223344-5678-4abc-9def-112233445566"
const own="12323344-5678-4abc-9def-112233445566"
const compile=ts.transpileModule(fs.readFileSync("website/lib/unibix/cbt-history-v12.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText
const mod={exports:{}}
new Function("exports","module","require",compile)(mod.exports,mod,s=>{
  assert.equal(s,"./identity")
  return {officialSchool:"Federal University Oye-Ekiti (FUOYE)",uidPattern:/^[a-f0-9-]{36}$/}
})
test("CBT history binds verified profile and school; never includes answers or hidden titles",async()=>{
  const writes=[]
  const open={id:uid,exam_id:exam,started_at:"2026-12-05T10:00:00Z",status:"in_progress",correct_answers:12,total_questions:20,
   exam:{title:"Math",course_code:"MTH 101",published:true},answer_key:"unreturned"}
  const archive={...open,status:"submitted",submitted_at:"2026-12-05T10:15:00Z",exam:{title:"Unpublished private title",published:false}}
  const db={from(t){writes.push(["from",t]);return this},select(cols){writes.push(["select",cols]);return this},eq(...a){writes.push(["eq",...a]);return this},order(){return this},async limit(n){assert.equal(n,40);return {data:[open,archive]}}}
  const found=await mod.exports.cbtHistory(db,own)
  assert.deepEqual(writes.filter(x=>x[0]==="eq"),[["eq","profile_id",own],["eq","exam.school","Federal University Oye-Ekiti (FUOYE)"]])
  assert.deepEqual(found.map(x=>[x.title,x.status,x.score,x.resumable]),[
    ["Math","in-progress",null,true],["Archived practice exam","finished",{correct:12,total:20},false],
  ])
  assert.doesNotMatch(JSON.stringify(found),/answer_key|Unpublished private title/)
  await assert.rejects(()=>mod.exports.cbtHistory(db,"client-assertion"),/Invalid student/)
})
test("explicit history resume cannot fall through to a new exam attempt",()=>{
  const route=fs.readFileSync(path.join("website","app","api","unibix","v1","route.ts"),"utf8")
  const owner=route.indexOf("owner.auth_user_id!==id.userId")
  const history=route.indexOf('action==="cbt-history"')
  const guard=route.indexOf('payload.attempt.id!==explicit')
  const start=route.indexOf('result=await classicStart')
  assert.ok(owner>=0&&history>owner&&guard>=0&&start>guard)
})
