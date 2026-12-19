const {test}=require("node:test")
const assert=require("node:assert/strict")
const {readFileSync}=require("node:fs")
const Module=require("node:module")
const ts=require("typescript")
const old=Module._extensions[".ts"]
Module._extensions[".ts"]=(m,file)=>m._compile(ts.transpileModule(readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,file)
const {SchoolGateway}=require("../src/official/gateway.ts")
const {parseActiveAttempt}=require("../src/cbt/contract.ts")
if(old)Module._extensions[".ts"]=old;else delete Module._extensions[".ts"]

const AUTH="https://hvilzrdcdcgtbxkkbjag.supabase.co", API="https://tobixfuoye.com.ng/api/unibix/v1"
const key="sb_publishable_mock_key_only"
const token="mockaccess-token-for-one-account"
const user={campus:"fuoye",email:"sample@example.test",displayName:"Sample Student"}
const session={access_token:token,refresh_token:"mock-refresh",expires_in:600}
const response=(v,s=200)=>Response.json(v,{status:s})
const example={id:"attempt-1",examId:"exam-1",deadlineMs:20000,serverNowMs:10000,
 questions:[{id:"question-1",text:"A verified mock exam question",options:[{id:"a",text:"Option A"},{id:"b",text:"Option B"}]}],answers:{}}
function vault(){
 let saved=null
 return {read:async()=>saved,write:async v=>{saved=v},clear:async()=>{saved=null}}
}

test("rejects unsafe configuration and keeps official account requests on distinct first-party paths",async()=>{
 assert.throws(()=>new SchoolGateway("sb_secret_not_publishable"))
 const seen=[];const store=vault()
 const g=new SchoolGateway(key,async(url,req={})=>{
   const body=req.body?JSON.parse(req.body):null;seen.push({url,body})
   if(url===API&&req.method!=="POST")return response({mobile:1})
   if(url===AUTH+"/auth/v1/otp"){assert.equal(req.headers.apikey,key);assert.equal(body.create_user,true);return response({})}
   if(url===AUTH+"/auth/v1/verify"){assert.equal(body.type,"email");return response(session)}
   assert.equal(url,API);assert.equal(req.headers.apikey,undefined);assert.equal(req.headers.Authorization,"Bearer "+token)
   assert.deepEqual(body,{action:"profile"});return response(user)
 },Date.now,store)
 await g.requestCampusCode("SAMPLE@EXAMPLE.TEST")
 assert.deepEqual(await g.verifyCampusCode("sample@example.test","123456"),user)
 assert.equal(await store.read(),"mock-refresh")
 assert.equal(seen.length,4)
})
test("checks server readiness before OTP and requests nothing if the release is disabled",async()=>{
 const seen=[]; const g=new SchoolGateway(key,async url=>{seen.push(url);return response({},503)})
 await assert.rejects(g.requestCampusCode("sample@example.test"),/not enabled/)
 assert.deepEqual(seen,[API])
})
test("new profile requires verified email and stores refresh only after canonical profile exists",async()=>{
 const store=vault()
 const g=new SchoolGateway(key,async(url,req)=>{
   if(url.endsWith("/auth/v1/verify"))return response(session)
   assert.equal(url,API)
   const p=JSON.parse(req.body)
   if(p.action==="profile")return response(null)
   if(p.action==="complete-profile"){assert.equal(p.p_name,"Sample Student");return response(user)}
   throw Error("unexpected API action")
 },Date.now,store)
 await assert.rejects(g.completeCampusProfile("Sample Student"),/Verify/)
 assert.equal(await g.verifyCampusCode(user.email,"123456"),null)
 assert.equal(await store.read(),null)
 assert.deepEqual(await g.completeCampusProfile("Sample Student"),user)
 assert.equal(await store.read(),"mock-refresh")
})
test("CBT binds each operation to selected exam and distinguishes active data from post-submit review",async()=>{
 const g=new SchoolGateway(key,async(url,req)=>{
   if(url.endsWith("/auth/v1/verify"))return response(session)
   const body=JSON.parse(req.body)
   if(body.action==="profile")return response(user)
   assert.equal(body.p_exam,"exam-1")
   if(body.action==="start")return response(example)
   if(body.action==="save"){assert.equal(body.p_question,"question-1");return response({...example,answers:{"question-1":"a"}})}
   if(body.action==="submit")return response({attemptId:"attempt-1",score:1,total:1,review:[{questionId:"question-1",selected:"a",correct:"a",explanation:"Worked explanation."}]})
   throw Error("unexpected request")
 })
 await g.verifyCampusCode(user.email,"123456")
 const a=g.attempt("exam-1")
 assert.ok(parseActiveAttempt(await a.startOrResume()))
 assert.equal(parseActiveAttempt(await a.save("attempt-1","question-1","a")).answers["question-1"],"a")
 assert.equal((await a.submit("attempt-1")).score,1)
 assert.equal(parseActiveAttempt({...example,questions:[{...example.questions[0],correct:"a"}]}),null)
})
test("rejects mismatched response destinations rather than consuming their data",async()=>{
 const g=new SchoolGateway(key,async()=>Object.defineProperty(response(session),"url",{value:"https://example.test"}))
 await assert.rejects(g.verifyCampusCode(user.email,"123456"))
})
