const assert=require("node:assert/strict"),fs=require("node:fs"),ts=require("typescript"),vm=require("node:vm"),{test}=require("node:test")
function read(path,modules={},globals={}){
 const exports={}
 const {outputText}=ts.transpileModule(fs.readFileSync(path,"utf8"),{fileName:path,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}})
 vm.runInNewContext(outputText,{exports,URL,Set,Map,AbortController,Date,setTimeout,clearTimeout,...globals,require:n=>{if(!(n in modules))throw Error("Unknown module "+n);return modules[n]}})
 return exports
}
const model=read("src/share/model.ts")
test("cold link is queued synchronously before home mounts; duplicate warm handlers deliver once",()=>{
 let now=1000;const ingress=read("src/share/ingress.ts",{"./model":model}).makeShareIngress(()=>now)
 const intent=read("app/+native-intent.tsx",{"../src/share/ingress":{shareIngress:ingress}}).redirectSystemPath
 const url="https://app.tobixfuoye.com.ng/s/aXDvdplb"
 assert.equal(intent({path:url,initial:true}),"unibix:///")
 const first=ingress.get()
 assert.equal(first.target.code,"aXDvdplb")
 assert.equal(first.target.view,"cbt")
 let deliveries=0;const close=ingress.subscribe(()=>deliveries++)
 assert.ok(ingress.accept(url)); assert.equal(deliveries,0)
 now=2100;assert.ok(ingress.accept(url));assert.equal(deliveries,1);assert.notEqual(ingress.get().at,first.at)
 const second="https://app.tobixfuoye.com.ng/s/CBn6CJov"
 assert.equal(intent({path:second,initial:false}),"unibix:///");assert.equal(deliveries,2);assert.equal(ingress.get().target.code,"CBn6CJov")
 assert.equal(intent({path:"unibix:///settings",initial:false}),"unibix:///settings");assert.equal(deliveries,2)
 close(); ingress.clear(); assert.equal(ingress.get(),undefined);assert.equal(deliveries,2)
})
test("restore-time and CBT-screen lookups share one read-only request; mismatch fails and can retry",async()=>{
 let calls=0,caseSensitive
 const fake="b1012026-1120-4101-8101-202611200102"
 const direct=model.sharedPath("/exam-practice/exams/"+fake)
 const resolver=read("src/share/resolve.ts",{"./model":model},{setTimeout:(fn,ms)=>ms===20000?0:setTimeout(fn,ms),fetch:async url=>{calls++;caseSensitive=url;return {ok:true,json:async()=>({id:fake,title:"BIO 101",native:true})}}}).resolveSharedExam
 const start=model.incomingShare("https://app.tobixfuoye.com.ng/s/aXDvdplb")
 const a=resolver(start),b=resolver(start)
 assert.equal(a,b);assert.equal((await b).id,fake);assert.equal(calls,1);assert.ok(caseSensitive.endsWith("?code=aXDvdplb"))
 assert.equal((await resolver(direct)).id,fake)
 const wrong=model.sharedPath("/exam-practice/exams/00000000-1111-4000-8000-000000000000")
 await assert.rejects(resolver(wrong));await assert.rejects(resolver(wrong));assert.equal(calls,4)
})
test("a linked first render selects the shared CBT pane without a catalogue detour or automatic timer",()=>{
 const w=fs.readFileSync("src/campus/workspace.tsx","utf8")
 const attempt=fs.readFileSync("src/cbt/screen.tsx","utf8")
 assert.match(w,/useState<CampusView>\(openShare\?\.target\.view\?\?"home"\)/)
 assert.match(w, /\{opened.cbt&&!sharedExam&&/)
 assert.match(attempt,/shared\?"Open questions"/)
 assert.equal((attempt.match(/transport\.startOrResume\(/g)||[]).length,1)
})

test("home resume card picks only unfinished work and preserves exact IDs",()=>{
 const {resumeRows}=read("src/campus/resume-model.ts")
 const row=(id,status,resumable,date)=>({attemptId:id,examId:"exam-"+id,title:"Practice "+id,status,resumable,startedAt:date})
 const items=resumeRows([
   row("done","finished",false,"2026-12-08T05:00:00Z"),
   row("recent","in-progress",true,"2026-12-08T04:00:00Z"),
   row("old","in-progress",true,"2026-12-08T03:00:00Z")
 ], [
   {pack:{id:"new",title:"Untouched"},progress:{finished:false,cursor:0,answers:{}}},
   {pack:{id:"offline-1",title:"Unfinished pack"},progress:{finished:false,cursor:2,answers:{a:2}}},
 ], [
   {id:"completed",chapter:4,chapterCount:5,title:"Done"},
   {id:"reading",chapter:2,chapterCount:8,title:"Real guide"},
 ],[])
 assert.deepEqual(Array.from(items.map(o=>o.id)),["recent","offline-1","reading"])
 assert.equal(items[0].examId,"exam-recent")
 assert.equal(items[2].label,"Continue reading · Chapter 3 of 8")
})
