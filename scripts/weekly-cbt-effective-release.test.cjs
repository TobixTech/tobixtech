const assert=require("node:assert/strict"),fs=require("node:fs"),ts=require("typescript")
const id="12345678-1234-1234-1234-123456789012",now=Date.now()
let row={title:"Fixture",state:"closed",ended_at:new Date(now-60000).toISOString(),closes_at:new Date(now+3600000).toISOString()},admin=true,released=false,upserts=0,manualCloses=0
const db={rpc:async()=>({data:null}),from(name){return {select(){return this},eq(){return this},not(){return Promise.resolve({count:1})},update(){manualCloses++;return {eq(){return this},then(resolve){row.state="closed";resolve({error:null})}}},async maybeSingle(){return {data:name==="unibix_cbt_rounds"?row:released?{released_at:new Date().toISOString()}:null}},async upsert(){upserts++;released=true;return {error:null}},delete(){return {eq:async()=>{released=false;return {error:null}}}}}}}
const deps={"@/lib/unibix/launch-controls":{readWeeklyLaunch:async()=>({roundId:id})},"@/lib/admin-role":{hasTrustedAdminRole:()=>admin},"@/lib/supabase/server":{createClient:async()=>({auth:{getUser:async()=>({data:{user:{id,email_confirmed_at:"yes"}}})}})},"@/lib/supabase/service":{createServiceClient:()=>db},"@/lib/unibix/identity":{uidPattern:/^[0-9a-f-]{36}$/}}
const {outputText}=ts.transpileModule(fs.readFileSync("app/api/admin/unibix/weekly-cbt-standings/route.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}})
const m={exports:{}};new Function("require","module","exports",outputText)(key=>deps[key]??require(key),m,m.exports)
const send=(action,confirm=false,origin="https://test.local")=>m.exports.POST(new Request("https://test.local/api/admin/unibix/weekly-cbt-standings?action="+action,{method:"POST",headers:{origin,...(confirm?{"x-unibix-confirm":"release-standings"}:{})}}))
;(async()=>{let r=await send("status");let data=await r.json();assert.equal(data.closedByClock,true);assert.equal(data.originalDeadlinePassed,false);assert.equal(data.published,false)
 r=await send("publish");assert.equal(r.status,400);assert.equal(upserts,0)
 admin=false;r=await send("publish",true);assert.equal(r.status,403);admin=true
 r=await send("publish",true,"https://evil.local");assert.equal(r.status,403);assert.equal(upserts,0)
 r=await send("publish",true);assert.equal(r.status,200);assert.equal(upserts,1);assert.equal(manualCloses,0)
 row={...row,state:"open",ended_at:null};r=await send("publish",true);assert.equal(r.status,409);assert.equal(upserts,1)
 row={...row,closes_at:new Date(now-1000).toISOString()};r=await send("publish",true);assert.equal(r.status,200);assert.equal(manualCloses,1);assert.equal(upserts,2)
 console.log("Explicit staff early and natural standings release gates passed; no implicit publication.")})().catch(e=>{console.error(e);process.exitCode=1})
