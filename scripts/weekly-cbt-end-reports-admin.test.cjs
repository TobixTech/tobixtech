const assert=require("node:assert/strict")
const fs=require("node:fs"),ts=require("typescript")
const id="12345678-1234-1234-1234-123456789012",attemptId="12345678-1234-1234-1234-123456789013"
const uidPattern=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const sample={attemptId,label:"Fixture student",track:"Mixed",trackKind:"mixed",prizeEligible:true,startedAt:"2026-12-24T07:10:00Z",deadline:"2026-12-24T07:20:00Z",submittedAt:"2026-12-24T07:15:00Z",score:1,total:2,status:"submitted",user_id:"PRIVATE_ACCOUNT",email:"private@example.invalid"}
let admin=true,state="open",calls=[],notFound=false
const db={from(){return {select(){return this},eq(){return this},async maybeSingle(){return {data:{state}}}}},async rpc(name,args){calls.push([name,args]);if(name==="unibix_cbt_admin_attempt")return {data:notFound?null:{...sample,answersAvailable:true,questions:[{position:1,prompt:"Synthetic prompt",options:["One","Two","Three","Four"],selectedOption:1,correctOption:1,isCorrect:true,secret:"raw-key"}]}}
return {data:{round:{id,title:"Fixture challenge",state},summary:{attempts:1,submitted:1,ongoing:0,expired:0},rows:[sample],total:1}}}}
const deps={"@/lib/admin-role":{hasTrustedAdminRole:()=>admin},"@/lib/supabase/server":{createClient:async()=>({auth:{getUser:async()=>({data:{user:{id,email_confirmed_at:"yes"}}})}})},"@/lib/supabase/service":{createServiceClient:()=>db},"@/lib/unibix/identity":{uidPattern}}
const {outputText}=ts.transpileModule(fs.readFileSync("app/api/admin/unibix/weekly-cbt-reports/route.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}})
const moduleObject={exports:{}};new Function("require","module","exports",outputText)(key=>deps[key]??require(key),moduleObject,moduleObject.exports)
const {POST}=moduleObject.exports
const send=(body,origin="https://test.local")=>POST(new Request("https://test.local/api/admin/unibix/weekly-cbt-reports",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(body)}))
;(async()=>{
 let r=await send({action:"list",roundId:id,offset:25},"https://evil.local");assert.equal(r.status,403)
 admin=false;r=await send({action:"list",roundId:id,offset:25});assert.equal(r.status,403);admin=true
 r=await send({action:"list",roundId:id,offset:-1});assert.equal(r.status,400);assert.equal(calls.length,0)
 r=await send({action:"list",roundId:id,offset:25});assert.equal(r.status,200);assert.match(r.headers.get("cache-control"),/no-store/);let data=await r.json()
 assert.equal(data.rows[0].label,sample.label);assert.equal(data.rows[0].email,undefined);assert.equal(data.rows[0].user_id,undefined);assert.deepEqual(calls.at(-1),["unibix_cbt_admin_report",{p_round:id,p_offset:25,p_limit:25}])
 r=await send({action:"detail",roundId:id,attemptId});data=await r.json();assert.equal(data.questions[0].selectedOption,1);assert.equal(data.questions[0].correctOption,null);assert.equal(data.questions[0].isCorrect,null)
 state="closed";r=await send({action:"detail",roundId:id,attemptId});data=await r.json();assert.equal(data.questions[0].correctOption,1);assert.equal(data.questions[0].isCorrect,true);assert.equal(data.questions[0].secret,undefined);assert.equal(data.user_id,undefined)
 assert.deepEqual(calls.at(-1),["unibix_cbt_admin_attempt",{p_round:id,p_attempt:attemptId}]);notFound=true;r=await send({action:"detail",roundId:id,attemptId});assert.equal(r.status,404)
 console.log("Staff report route: authorization, page boundaries, protected keys, minimal identity and missing attempt passed")
})().catch(e=>{console.error(e);process.exitCode=1})
