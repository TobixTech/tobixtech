const {test}=require("node:test")
const assert=require("node:assert/strict")
const fs=require("node:fs")
const ts=require("typescript")
const vm=require("node:vm")
const historyFile="src/tobix-ai/history-model.ts"
function run(path,modules={},extra={}){
 const exports={}
 const src=ts.transpileModule(fs.readFileSync(path,"utf8"),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
 vm.runInNewContext(src,{exports,process:{env:{EXPO_PUBLIC_UNIBIX_AI_REPLY_ALERTS:"1"}},AbortController,...extra,require:name=>modules[name]??{}},{filename:path})
 return exports
}
test("release startup and sign-out cannot read, write, or subscribe for an unverified account", async()=>{
 const {chatAccountKey}=run(historyFile)
 assert.throws(()=>chatAccountKey(""),/Verified account required/)
 let reads=0,writes=0,subscribers=0,requests=0,cleanups=[]
 const hooks={
   useEffect:fn=>{const out=fn();if(typeof out==="function")cleanups.push(out)},
   useRef:current=>({current}),useState:x=>[x,()=>{}],useCallback:fn=>fn,
 }
 const {useReplyDelivery}=run("src/tobix-ai/use-reply-delivery.ts",{
  "react":hooks,"react-native":{Platform:{OS:"android"},AppState:{addEventListener:()=>{subscribers++;return{remove(){}}}}},
  "expo-sqlite":{useSQLiteContext:()=>({})},
  "../local":{readValue:async()=>{reads++;return null},writeValue:async()=>{writes++}},
  "../push/notification-policy":{aiReplyAlertsEnabled:true},"./history-model":{chatAccountKey},"./reply-job-model":{parseReplyJob:()=>null},
 })
 for(const email of [undefined,"","bad-profile"]){
   const d=useReplyDelivery(email,async()=>{requests++},true)
   assert.equal(d.available,false)
   assert.equal(await d.start({},"example",[]),false)
   cleanups.splice(0).forEach(fn=>fn())
 }
 assert.deepEqual([reads,writes,subscribers,requests],[0,0,0,0])
 assert.equal(useReplyDelivery("student@example.test",async()=>{requests++},true).available,true)
 assert.equal(reads,2)
 assert.equal(subscribers,1)
})
