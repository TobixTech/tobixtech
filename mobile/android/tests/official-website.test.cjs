const {test}=require("node:test")
const assert=require("node:assert/strict")
const {readFileSync}=require("node:fs")
const path=require("node:path")
const Module=require("node:module")
const ts=require("typescript")
const root=path.resolve(__dirname,"../website")
const JWT="header.body.signature",uid="aaeee111-2200-4444-8222-aaaaaaaaaaaa"
const onSite="https://hvilzrdcdcgtbxkkbjag.supabase.co"
let serviceCalls=0, authCalls=0, student
const originalResolve=Module._resolveFilename, originalLoad=Module._load, originalTs=Module._extensions[".ts"]
Module._extensions[".ts"]=(m,file)=>m._compile(ts.transpileModule(readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,file)
Module._resolveFilename=function(spec,...args){
 if(spec.startsWith("@/")&&!spec.includes("supabase/service")&&!spec.includes("published-study-pairs")&&!spec.includes("/attempt/")&&!spec.endsWith("/attempt/route"))
   return path.join(root,spec.slice(2)+(spec.endsWith(".json")?"":".ts"))
 return originalResolve.call(this,spec,...args)
}
Module._load=function(spec,...args){
 if(spec==="server-only")return {}
 if(spec==="@supabase/supabase-js")return {createClient:(url,key)=>{
   assert.equal(url,onSite);assert.equal(key,"public-mock-key")
   return {auth:{getUser:async(v)=>{authCalls++;return v===JWT?{data:{user:student},error:null}:{data:{user:null},error:{}}}}}
 }}
 if(spec==="@/lib/supabase/service")return {createServiceClient:()=>{serviceCalls++;throw Error("database should not be reached")}}
 if(spec==="@/lib/unibix/ai-reply-api")return {isAiReplyAction:()=>false,aiReplyApi:()=>{throw Error("AI delivery adapter should not be reached")}}
 if(spec==="@/lib/unibix/analytics")return {trackUniBix:()=>{throw Error("analytics should not be reached")}}
 if(spec==="@/lib/unibix/accommodation-payments-v12")return {isAccommodationPaymentsAction:()=>false,accommodationPaymentsApi:()=>{throw Error("payment adapter should not be reached")}}
 if(spec==="@/lib/unibix/accommodation-booking-v12")return {isAccommodationBookingAction:()=>false,accommodationBookingApi:()=>{throw Error("booking adapter should not be reached")}}
 if(spec==="@/lib/unibix/tobix-ai-v12")return {isTobixAiAction:()=>false,tobixAiApi:()=>{throw Error("AI adapter should not be reached")}}
 if(spec==="@/lib/cbt/published-study-pairs"||spec.includes("exam-practice/[id]/attempt/"))return {}
 return originalLoad.call(this,spec,...args)
}
const {GET,POST}=require("../website/app/api/unibix/v1/route.ts")
const {toActiveAttempt,toResult}=require("../website/lib/unibix/shape.ts")
const {withMobileClassicStudent,mobileClassicStudent}=require("../website/lib/unibix/identity.ts")
Module._resolveFilename=originalResolve;Module._load=originalLoad;if(originalTs)Module._extensions[".ts"]=originalTs;else delete Module._extensions[".ts"]
const req=({token,origin}={})=>new Request("https://tobixfuoye.com.ng/api/unibix/v1",{method:"POST",headers:{...(token?{authorization:"Bearer "+token}:{}),...(origin?{origin}:{})},body:JSON.stringify({action:"profile",email:"different@example.test"})})
test("release defaults off; malformed, wrong and unconfirmed users and non-pilots stop before database access",async()=>{
 delete process.env.UNIBIX_MOBILE_MODE
 assert.equal(GET().status,503);assert.equal((await POST(req())).status,503)
 process.env.NEXT_PUBLIC_SUPABASE_URL=onSite
 process.env.SUPABASE_URL=onSite
 process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY="public-mock-key"
 process.env.UNIBIX_MOBILE_MODE="pilot";process.env.UNIBIX_PILOT_EMAILS="owner@example.test"
 assert.equal(GET().status,200)
 assert.equal((await POST(req({token:JWT,origin:"https://example.test"}))).status,400)
 assert.equal((await POST(req({token:"nope"}))).status,401)
 assert.equal(authCalls,0)
 student={id:uid,email:"other@example.test",email_confirmed_at:null}
 assert.equal((await POST(req({token:JWT}))).status,401)
 student.email_confirmed_at="2026-12-01"
 assert.equal((await POST(req({token:JWT}))).status,403)
 assert.equal(serviceCalls,0)
})
test("the classic identity binding is isolated between overlapping requests",async()=>{
 const a={id:"a",email:"a@example.test",name:"A"},b={id:"b",email:"b@example.test",name:"B"}
 await Promise.all([a,b].map((profile,i)=>withMobileClassicStudent(profile,async()=>{
  await new Promise(r=>setTimeout(r,(i+1)*5));assert.equal(mobileClassicStudent(),profile)
 })))
 assert.equal(mobileClassicStudent(),undefined)
})
test("active CBT transmits choice text and the server deadline but not correctness",()=>{
 const attempt=toActiveAttempt(uid,{attempt:{id:uid,started_at:"2026-12-01T00:00:00Z",status:"in_progress"},
  duration_minutes:25,server_now:"2026-12-01T00:04:00Z",answers:{[uid]:"b",foreign:"c"}},
 [{id:uid,question_text:"Question",option_a:"A",option_b:"B",option_c:"C",option_d:"D",correct_option:"a",explanation:"Never public before submission"}])
 assert.equal(attempt.deadlineMs-attempt.serverNowMs,21*60*1000)
 assert.deepEqual(Object.keys(attempt.answers),[uid])
 assert.equal(JSON.stringify(attempt).includes("Never public"),false)
 assert.throws(()=>toResult(uid,{correct_answers:0,total_questions:1,answers:[]}))
 assert.equal(toResult(uid,{correct_answers:0,total_questions:1,answers:[{question_id:uid,selected_option:null,correct_option:"c",explanation:"Reviewed"}]}).review[0].correct,"c")
})
