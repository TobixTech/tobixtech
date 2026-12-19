const {test}=require("node:test")
const assert=require("node:assert/strict")
const fs=require("node:fs"),vm=require("node:vm"),ts=require("typescript")
const patch=fs.readFileSync("website/staged-release/UniBix-1.2.1-CBT-notice-backend.patch","utf8")
const staged=patch.split("+++ b/lib/unibix/cbt-notice-v121.ts\n")[1].split("\n").filter(line=>line.startsWith("+")).map(line=>line.slice(1)).join("\n")
const uuid=/^[a-z0-9]{8}(?:-[a-z0-9]{4}){3}-[a-z0-9]{12}$/i
const SCHOOL="Federal University Oye-Ekiti (FUOYE)"
const owner="11111111-1111-1111-1111-111111111111",other="22222222-2222-2222-2222-222222222222",profile="33333333-3333-3333-3333-333333333333"
const event="44444444-4444-4444-4444-444444444444",source="55555555-5555-5555-5555-555555555555"
const exp={}
vm.runInNewContext(ts.transpileModule(staged,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText,
  {exports:exp,require:x=>x==="server-only"?{}:{officialSchool:SCHOOL,uidPattern:uuid}})
const query=async(db,user=owner,ref=event)=>JSON.parse(JSON.stringify(await exp.cbtNoticeDestination(db,user,profile,ref)))
function db({kind="set",owner_uid=kind==="set"?null:owner,leader=event,members=[],current=true,correct=7,attemptStatus="submitted",examPublished=true}={}){
  const calls=[]
  return {calls,rpc:async()=>({data:current,error:null}),from(table){
    const method=(name,...args)=>{calls.push([table,name,...args]);return builder}
    const builder={select:x=>method("select",x),eq:(...x)=>method("eq",...x),or:x=>method("or",x),
      neq:(...x)=>method("neq",...x),in:(...x)=>method("in",...x),not:(...x)=>method("not",...x),
      limit:async()=>({data:members,error:null}),
      async maybeSingle(){
        if(table==="unibix_cbt_push_events")return {data:{kind,source_id:source,batch_leader:leader,owner_uid},error:null}
        if(table==="practice_exams")return {data:examPublished?{id:source,title:"GST 101",course_code:"GST101"}:null,error:null}
        if(table==="exam_attempts")return {data:["submitted","failed"].includes(attemptStatus)?{correct_answers:correct,total_questions:10,exam:{title:"GST 101",course_code:"GST101",published:examPublished}}:null,error:null}
        throw new Error("Unexpected query")
      },
    }
    return builder
  }}
}
test("single current sets resolve directly; grouped and unpublished sets stay catalogue",async()=>{
  assert.deepEqual(await query(db()),{kind:"set",examId:source,title:"GST 101",code:"GST101"})
  assert.deepEqual(await query(db({members:[{id:other}]})),{kind:"catalogue"})
  assert.deepEqual(await query(db({leader:other})),{kind:"catalogue"})
  assert.deepEqual(await query(db({current:false})),{kind:"catalogue"})
  assert.deepEqual(await query(db({examPublished:false})),{kind:"catalogue"})
})
test("private result binds both the alert owner and the current FUOYE attempt profile",async()=>{
  const d=db({kind:"result"})
  assert.deepEqual(await query(d),{kind:"result",title:"GST 101",code:"GST101",correct:7,total:10})
  assert.ok(d.calls.some(x=>x[0]==="exam_attempts"&&x[1]==="eq"&&x[2]==="profile_id"&&x[3]===profile))
  assert.ok(d.calls.some(x=>x[0]==="exam_attempts"&&x[1]==="or"&&x[2]===`user_id.is.null,user_id.eq.${owner}`))
  assert.ok(d.calls.some(x=>x[0]==="exam_attempts"&&x[1]==="eq"&&x[2]==="exam.school"&&x[3]===SCHOOL))
  const denied=db({kind:"result"})
  assert.deepEqual(await query(denied,other),{kind:"catalogue"})
  assert.equal(denied.calls.some(x=>x[0]==="exam_attempts"),false)
  assert.deepEqual(await query(db({kind:"result",owner_uid:null})),{kind:"catalogue"})
  assert.deepEqual(await query(db({kind:"result",attemptStatus:"in_progress"})),{kind:"catalogue"})
  assert.deepEqual(await query(db({kind:"result",correct:11})),{kind:"catalogue"})
})
test("malformed links don't reach the database and archived titles aren't exposed",async()=>{
  const d=db()
  assert.deepEqual(await query(d,owner,"file:///random"),{kind:"catalogue"})
  assert.equal(d.calls.length,0)
  assert.deepEqual(await query(db({kind:"result",examPublished:false})),{kind:"result",title:"Archived practice exam",code:"CBT",correct:7,total:10})
})
