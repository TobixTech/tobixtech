const {readFileSync:read}=require("node:fs")
const assert=require("node:assert/strict")
const ts=require("typescript")
const React=require("react")
const {renderToStaticMarkup}=require("react-dom/server")
const compile=(path,deps)=>{
 const {outputText,diagnostics}=ts.transpileModule(read(path,"utf8"),{fileName:path,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}})
 assert.equal(diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0)
 const module={exports:{}}
 new Function("require","module","exports",outputText)(key=>Object.hasOwn(deps,key)?deps[key]:require(key),module,module.exports)
 return module.exports
}
const id="12345678-1234-1234-1234-123456789012"
const uidPattern=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const serverNow="2026-12-24T05:00:00Z"
const base={id,title:"Private fixture",opens_at:"2026-12-25T08:00:00Z",closes_at:"2027-01-02T22:59:00Z",duration_seconds:900,draft_revision:3,archived_at:null}
const {WeeklyChallengeEditor}=compile("app/admin/unibix/weekly-cbt/editor.tsx",{"next/navigation":{useRouter:()=>({refresh(){}})},"./builder":{WeeklyChallengeBuilder:()=>null,builderRequest:async()=>({draft:null})},"./reports":{ChallengeReports:()=>null}})
const render=(round,selected)=>renderToStaticMarkup(React.createElement(WeeklyChallengeEditor,{rounds:[round],selected,serverNow}))
let html=render({...base,state:"open"},id)
assert.match(html,/Scheduled · not yet open/);assert.match(html,/Cancel schedule/);assert.doesNotMatch(html,/Delete draft/)
html=render({...base,state:"open"},null);assert.match(html,/Upcoming · not selected · protected/);assert.doesNotMatch(html,/Cancel schedule/)
html=render({...base,state:"open",opens_at:"2026-12-23T08:00:00Z"},id);assert.match(html,/Open · protected/);assert.match(html,/End permanently/);assert.match(html,/Pause challenge/);assert.match(html,/Student submissions/);assert.doesNotMatch(html,/Cancel schedule/)
html=render({...base,state:"open",paused_at:serverNow,opens_at:"2026-12-23T08:00:00Z"},id);assert.match(html,/Resume challenge/);assert.doesNotMatch(html,/Pause challenge/);
html=render({...base,state:"open",opens_at:"2026-12-23T08:00:00Z",closes_at:"2026-12-23T09:00:00Z"},id);assert.match(html,/Reopen same challenge/);
html=render({...base,state:"closed",closes_at:"2026-12-23T08:00:00Z"},null);assert.match(html,/Closed · protected/);assert.doesNotMatch(html,/Delete draft/)
html=render({...base,state:"draft"},null);assert.match(html,/Edit draft/);assert.match(html,/Schedule challenge/);assert.match(html,/Delete draft \(Archive\)/)
html=render({...base,state:"draft",archived_at:serverNow},null);assert.match(html,/Archived drafts/);assert.match(html,/Restore draft/);assert.doesNotMatch(html,/Edit draft|Schedule challenge|Delete draft/)
let admin=true,calls=[],rpcError=null,replyRound={id,state:"draft",draft_revision:4,archived_at:null}
const {POST}=compile("app/api/admin/unibix/weekly-cbt/route.ts",{
 "@/lib/admin-role":{hasTrustedAdminRole:()=>admin},
 "@/lib/supabase/server":{createClient:async()=>({auth:{getUser:async()=>({data:{user:{id,email_confirmed_at:"yes"}}})}})},
 "@/lib/supabase/service":{createServiceClient:()=>({rpc:async(name,args)=>{calls.push([name,args]);return {data:replyRound,error:rpcError}}})},
 "@/lib/unibix/identity":{uidPattern}
})
const req=(body,origin="https://test.local")=>new Request("https://test.local/api/admin/unibix/weekly-cbt",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(body)})
;(async()=>{
 let r=await POST(req({action:"unschedule",id,revision:3},"https://other.local"));assert.equal(r.status,403)
 admin=false;r=await POST(req({action:"archive",id,revision:3}));assert.equal(r.status,403);admin=true
 r=await POST(req({action:"schedule",id}));assert.equal(r.status,400);assert.equal(calls.length,0)
 r=await POST(req({action:"end",id,revision:3}));assert.equal(r.status,400);assert.equal(calls.length,0)
 r=await POST(req({action:"end",id,revision:3,confirm:true}));assert.equal(r.status,200);assert.deepEqual(calls.pop(),["unibix_cbt_end_round",{p_round:id,p_revision:3}])
 for(const action of ["pause","resume","reopen"]){r=await POST(req({action,id,revision:3,confirm:true,...(action==="reopen"?{minutes:10}:{})}));assert.equal(r.status,200);assert.deepEqual(calls.pop(),["unibix_cbt_pause_manage",{p_actor:id,p_round:id,p_revision:3,p_action:action,p_minutes:action==="reopen"?10:null}])}
 for(const action of ["schedule","unschedule","archive","restore"]){
   r=await POST(req({action,id,revision:3}));assert.equal(r.status,200)
   assert.deepEqual(await r.json(),{round:replyRound})
   assert.deepEqual(calls.pop(),action==="schedule"?["unibix_cbt_schedule_round",{p_round:id,p_revision:3}]:["unibix_cbt_manage_round",{p_round:id,p_revision:3,p_action:action}])
 }
 for(const [message,status,pattern] of [["stale_round_revision",409,/Reload/],["round_not_unschedulable",409,/not opened/],["round_has_attempts",409,/attempted/],["round_not_archivable",409,/private drafts/],["round_not_restorable",409,/archived private/],["round_not_schedulable",409,/future draft/],["round_not_found",404,/not found/],["round_not_endable",409,/running challenge/]]){
   rpcError={code:"P0001",message};r=await POST(req({action:"archive",id,revision:3}));assert.equal(r.status,status);assert.match((await r.json()).error,pattern)
 }
 rpcError={code:"P0001",message:"private internal detail"};r=await POST(req({action:"archive",id,revision:3}));assert.equal(r.status,503);assert.doesNotMatch(await r.text(),/private internal detail/)
 console.log("Weekly challenge lifecycle admin route and status/action rendering assertions passed.")
})().catch(e=>{console.error(e);process.exitCode=1})
