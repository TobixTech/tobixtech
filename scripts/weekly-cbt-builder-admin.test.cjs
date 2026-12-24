const assert=require("node:assert/strict")
const fs=require("node:fs")
const ts=require("typescript")
const React=require("react")
const {renderToStaticMarkup}=require("react-dom/server")
function load(path,overrides={}){
  const source=fs.readFileSync(path,"utf8")
  const {outputText,diagnostics}=ts.transpileModule(source,{fileName:path,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}})
  assert.equal(diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,path)
  const module={exports:{}}
  new Function("require","module","exports",outputText)(key=>Object.hasOwn(overrides,key)?overrides[key]:require(key),module,module.exports)
  return module.exports
}
const identity={uidPattern:/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i}
const model=load("app/api/admin/unibix/weekly-cbt-builder/model.ts",{"@/lib/unibix/identity":identity})
const makeId=i=>"12345678-1234-1234-1234-"+String(i).padStart(12,"0")
const group=(n,subject)=>({subject,bankIds:[makeId(n)],quotas:{easy:5,medium:5,hard:0,unknown:0}})
const track={kind:"mixed",title:"Mixed",prizeEligible:true,durationSeconds:900,groups:[group(1,"GST"),group(2,"COS")]}
const input={action:"create",title:"Holiday Challenge",opensAt:new Date(Date.now()+86_400_000).toISOString(),closesAt:new Date(Date.now()+172_800_000).toISOString(),tracks:[track]}
assert(model.builderPayload.safeParse(input).success)
assert.equal(model.builderWindowError(input),null)
assert(!model.builderPayload.safeParse({...input,tracks:[{...track,groups:[group(1,"GST")]}]}).success)
assert(!model.builderPayload.safeParse({...input,tracks:[{...track,groups:[group(1,"GST"),group(1,"COS")]}]}).success)
assert(!model.builderPayload.safeParse({...input,tracks:[{...track,groups:[group(1,"GST"),group(2,"gst")]}]}).success)
assert(!model.builderPayload.safeParse({...input,tracks:[{...track,durationSeconds:99999}]}).success)
assert(!model.builderPayload.safeParse({...input,tracks:[{...track,groups:[{...group(1,"GST"),quotas:{easy:30,medium:30,hard:0,unknown:0}},group(2,"COS")]}]}).success)
assert.match(model.builderWindowError({...input,tracks:[track,{...track,title:"second mixed"}]}),/exactly one/)
assert.match(model.builderWindowError({...input,closesAt:input.opensAt}),/enough time/)
const subj={kind:"subject",title:"GST only",prizeEligible:false,durationSeconds:900,groups:[{...group(1,"GST"),quotas:{easy:5,medium:10,hard:0,unknown:0}}]}
assert(model.builderPayload.safeParse({...input,tracks:[track,subj]}).success)
assert(!model.builderPayload.safeParse({...input,tracks:[track,{...subj,prizeEligible:true}]}).success)
const {WeeklyChallengeBuilder}=load("app/admin/unibix/weekly-cbt/builder.tsx")
const html=renderToStaticMarkup(React.createElement(WeeklyChallengeBuilder,{draft:null,onClose(){},onSaved(){}}))
assert.match(html,/Eligible bank picker/)
assert.match(html,/Save private draft/)
assert.match(html,/Official mixed track/)
assert.match(html,/Add subject track/)
assert.match(html,/No banks selected/)
let calls=[],admin=true,rpcData=true,rpcError=null
const {POST}=load("app/api/admin/unibix/weekly-cbt-builder/route.ts",{
  "@/lib/admin-role":{hasTrustedAdminRole:()=>admin},
  "@/lib/supabase/server":{createClient:async()=>({auth:{getUser:async()=>({data:{user:{id:makeId(99),email_confirmed_at:"yes"}}})}})},
  "@/lib/supabase/service":{createServiceClient:()=>({rpc:async(name,args)=>{calls.push([name,args]);return {data:rpcData,error:rpcError}}})},
  "./model":model
})
const request=(body,origin="https://test.local")=>new Request("https://test.local/api/admin/unibix/weekly-cbt-builder",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(body)})
;(async()=>{
  let r=await POST(request(input,"https://other.local"));assert.equal(r.status,403);assert.equal(calls.length,0)
  admin=false;r=await POST(request(input));assert.equal(r.status,403);assert.equal(calls.length,0);admin=true
  r=await POST(request({...input,tracks:[]}));assert.equal(r.status,400);assert.equal(calls.length,0)
  rpcData=makeId(11);r=await POST(request(input));assert.equal(r.status,201);assert.deepEqual(calls.pop(),["unibix_cbt_builder_create",{p_title:input.title,p_opens:input.opensAt,p_closes:input.closesAt,p_tracks:input.tracks}]);assert.equal((await r.json()).id,makeId(11))
  rpcData=false;r=await POST(request({...input,action:"edit",id:makeId(11),revision:2}));assert.equal(r.status,409);assert.equal(calls.pop()[0],"unibix_cbt_builder_update")
  rpcData=null;r=await POST(request({action:"read",id:makeId(10)}));assert.deepEqual(await r.json(),{draft:null})
  rpcData=[];r=await POST(request({action:"banks",search:"GST",offset:30}));assert.deepEqual(await r.json(),{banks:[]})
  assert.deepEqual(calls.pop(),["unibix_cbt_builder_banks",{p_search:"GST",p_limit:30,p_offset:30}])
  rpcError={code:"P0001",message:"private question"};r=await POST(request(input));assert.equal(r.status,409);assert.doesNotMatch(await r.text(),/private question/)
  console.log("Builder admin schema, render and protected route tests passed.")
})().catch(e=>{console.error(e);process.exitCode=1})
