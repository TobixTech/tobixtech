// Unit tests exercise the real direct and queued metering entry points with a fake provider and DB.
// Requires TypeScript (the site's declared dev dependency). No network.
const {readFileSync}=require("node:fs")
const {join}=require("node:path")
const {test}=require("node:test")
const assert=require("node:assert/strict")
const ts=require("typescript")
const vm=require("node:vm")
const root=join(__dirname,"..")
const owner="11111111-1111-4111-8111-111111111111"
const ids={p_uid:owner,p_installation:"a".repeat(16),p_request:"22222222-2222-4222-8222-222222222222",p_lease:"33333333-3333-4333-8333-333333333333"}
const row={owner_uid:ids.p_uid,installation:ids.p_installation,request_id:ids.p_request,lease:ids.p_lease,messages:[{role:"user",content:"How do I prepare for an exam?"}],attempts:1}
function load(path,modules,env){
 const exports={}
 const result=ts.transpileModule(readFileSync(join(root,path),"utf8"),{reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}})
 assert.equal(result.diagnostics.length,0)
 vm.runInNewContext(result.outputText,{exports,require:(name)=>{if(name==="server-only")return {};if(Object.hasOwn(modules,name))return modules[name];throw Error("unexpected import "+name)},
   Response,AbortSignal,crypto,process:{env}})
 return exports
}
function fixture({policy=true,reserve="reserved",providerError=false,finishError=false}={}){
 const calls=[],aiCalls=[]
 const db={rpc:async(name,args)=>{
   calls.push([name,args])
   if(name==="unibix_ai_take")return {data:true}
   if(["plus_reserve","unibix_ai_reply_reserve"].includes(name))return {data:reserve}
   if(name==="unibix_ai_reply_metered_finish"&&finishError)return {error:Error("ambiguous DB")}
   return {data:true}
 },from:()=>({update:()=>({eq:()=>({eq:()=>({select:()=>({single:async()=>({data:{ticket:"fixture"}})})})})})})}
 const env={UNIBIX_TOBIX_AI_ENABLED:"1",UNIBIX_CENTRE_ENABLED:"1",GROQ_API_KEY:"fixture-only"}
 const generateText=async(opts)=>{
   aiCalls.push(opts);
   if(providerError)throw Error("synthetic provider failure")
   return {text:"Review your notes.",finishReason:"stop",usage:{inputTokens:123,outputTokens:45}}
 }
 const core={policy:async()=>({ai_meter:policy}),student:async()=>null}
 const groq={createGroq:()=>model=>model}
 const meter=load("lib/revenue/meter.ts",{ai:{generateText},"@ai-sdk/groq":groq,"node:crypto":{},"@/lib/supabase/service":{createServiceClient:()=>db},"./core":core},env)
 const ai=load("lib/unibix/tobix-ai-v12.ts",{ai:{generateText},"@ai-sdk/groq":groq,"@/lib/ai-utils":{},"@/lib/unibix/ai-site-context":{aiSiteContext:async()=>({prompt:"synthetic context"})},"@/lib/revenue/core":core,"@/lib/revenue/meter":meter},env)
 const direct=()=>ai.tobixAiApi(db,{userId:owner,email:"fixture@test.invalid"},{auth_user_id:owner},"tobix-ai-chat",{p_messages:row.messages})
 return {db,ai,calls,aiCalls,direct,queued:()=>ai.runQueuedTobixAiReply(db,row)}
}
test("queued and direct use exactly the same chosen model and maximum cost",async()=>{
 const q=fixture();await q.queued();assert.equal(q.aiCalls.length,1);assert.deepEqual(q.calls.map(x=>x[0]),["unibix_ai_reply_reserve","unibix_ai_reply_metered_finish"])
 const direct=fixture();assert.equal((await direct.direct()).status,200)
 const a=q.calls[0][1],b=direct.calls[1][1];assert.equal(a.p_model,b.p_model);assert.equal(a.p_max,b.p_max)
 assert.equal(q.calls[1][1].p_answer,"Review your notes.")
 assert.equal(q.calls[1][1].p_input_tokens,123);assert.equal(q.calls[1][1].p_output_tokens,45)
 assert.equal(q.calls[1][1].p_retry,false);assert.equal(q.calls[1][1].p_uid,owner)
})
test("queue blocks model attempts for credits, budget, stale lease or duplicate",async()=>{
 for(const [status,reason] of [["limit","credits"],["budget","budget"],["duplicate",null],["stale",null]]){
  const f=fixture({reserve:status});await f.queued();assert.equal(f.aiCalls.length,0)
  if(reason){assert.equal(f.calls[1][1].p_failure,reason);assert.equal(f.calls[1][1].p_retry,false)}
  else assert.equal(f.calls.length,1)
 }
 const direct=fixture({reserve:"limit"});assert.equal((await direct.direct()).status,429);assert.equal(direct.aiCalls.length,0)
})
test("failed provider refunds via atomic settlement while keeping the reply retryable",async()=>{
 const f=fixture({providerError:true});await f.queued();assert.equal(f.aiCalls.length,1)
 assert.equal(f.calls[1][1].p_retry,true);assert.equal(f.calls[1][1].p_answer,null)
})
test("ambiguous successful SQL commit is never followed by a second finish/refund",async()=>{
 const f=fixture({finishError:true});await assert.rejects(f.queued(),/finish unavailable/);assert.equal(f.calls.length,2);assert.equal(f.aiCalls.length,1)
})
test("legacy queue behaviour remains when admin explicitly disables metering",async()=>{
 const f=fixture({policy:false});await f.queued();assert.equal(f.aiCalls.length,1);assert.equal(f.calls[0][0],"unibix_ai_reply_finish")
})
test("API early zero-credit check returns 429 and a later failed outcome exposes reason",async()=>{
 const calls=[]
 const env={UNIBIX_CENTRE_ENABLED:"1"}
 const db={rpc:async(name)=>{calls.push(name);return {data:"credits"}},
  from:()=>({select:()=>({match:()=>({gt:()=>({maybeSingle:async()=>({data:{state:"failed",failure_reason:"credits"}})})})})})}
 const api=load("lib/unibix/ai-reply-api.ts",{
   "./ai-reply-rollout.mjs":{aiReplyRollout:()=>true,aiReplyAllowed:()=>true},
   "./ai-reply-contract.mjs":{isAiReplyAction:()=>true,parseAiReply:(body)=>body},
   "@/lib/revenue/core":{policy:async()=>({ai_meter:true})}
 },env)
 const start=await api.aiReplyApi(db,owner,{action:"ai-reply-start",requestId:ids.p_request,installationId:ids.p_installation,messages:row.messages})
 assert.equal(start.status,429);assert.equal(calls[0],"unibix_ai_reply_metered_enqueue")
 const get=await api.aiReplyApi(db,owner,{action:"ai-reply-get",requestId:ids.p_request,installationId:ids.p_installation})
 assert.deepEqual(await get.json(),{requestId:ids.p_request,status:"failed",failureReason:"credits"})
})

