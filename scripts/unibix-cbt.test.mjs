import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {runInNewContext} from "node:vm"

const source=readFileSync(new URL("../public/uni-assets/home.js",import.meta.url),"utf8")
function app(mockHistory){
  const nodes=new Map()
  const get=key=>{
    if(!nodes.has(key))nodes.set(key,{innerHTML:"",insertAdjacentHTML(){},classList:{add(){},remove(){}}})
    return nodes.get(key)
  }
  const context={
    document:{querySelector:get,querySelectorAll:()=>[],addEventListener(){},hidden:true},
    navigator:{userAgent:"iPhone",onLine:false},window:{addEventListener(){},scrollTo(){}},
    location:{hash:"#cbt"},matchMedia:()=>({matches:false}),setInterval(){},AbortSignal,
    fetch:async()=>Response.json(mockHistory),
  }
  runInNewContext(source,context)
  return {context,get}
}

test("UniBix exam and bookmark navigation stays in the app",()=>{
  const {context,get}=app({})
  assert.match(context.paper({id:"sample"},0),/href="\/uni\/cbt\/sample"/)
  assert.match(get("main").innerHTML,/href="\/uni\/cbt\/bookmarks"/)
  assert.doesNotMatch(source,/['"]\/exam-practice/)
})
test("History opens the selected attempt, including a submitted result",async()=>{
  const {context,get}=app({attempts:["submitted","in_progress"].map((status,i)=>({
    examId:"example",attemptId:"test"+i,available:true,status,startedAt:"2026-01-01"
  }))})
  await runInNewContext("attempts(revision)",context)
  for(const i of [0,1])assert.ok(get("#history").innerHTML.includes("/uni/cbt/example?attempt=test"+i))
})

test("Catalogue shares pending requests and lets students retry after failure",async()=>{
  const {context}=app({})
  let requests=0
  context.fetch=async()=>++requests===1?new Response(null,{status:503}):Response.json([{slug:"guide"}])
  const first=context.fetchCatalogue("study")
  assert.equal(first,context.fetchCatalogue("study"))
  await assert.rejects(first)
  assert.equal((await context.fetchCatalogue("study"))[0].slug,"guide")
  await context.fetchCatalogue("study")
  assert.equal(requests,2)
})
