import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import vm from "node:vm"
import {stripTypeScriptTypes} from "node:module"

const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8")
const helper=read("public/uni-assets/limit-prompt.js")
const {limitCopy,isLimitResponse,openLimitPrompt}=await import("data:text/javascript;base64,"+Buffer.from(helper).toString("base64"))
const upgrade={cbt:true,ai:true,study:true}
const basic={level:"Basic",sales:true,sets:0,ai:0,chapters:2,upgrade}
test("only typed quota errors trigger CBT/AI modal; no false upgrade for equal plan or failures",()=>{
 assert.equal(isLimitResponse(429,{code:"DAILY_LIMIT"},"cbt"),true)
 assert.equal(isLimitResponse(429,{code:"DAILY_AI_LIMIT"},"ai"),true)
 for(const status of [400,401,403,423,500,503])assert.equal(isLimitResponse(status,{code:"DAILY_LIMIT"},"cbt"),false)
 assert.equal(isLimitResponse(429,{error:"budget"},"ai"),false)
 assert.equal(isLimitResponse(429,{code:"DAILY_LIMIT"},"ai"),false)
 assert.equal(isLimitResponse(429,null,"ai"),false)
 assert.equal(limitCopy("cbt",basic).href,"/plus")
 assert.equal(limitCopy("study",basic,false,2).href,"/plus")
 assert.equal(limitCopy("ai",{...basic,upgrade:{...upgrade,ai:false}}).action,null)
 for(const level of ["Plus","Trial","Preview"])for(const kind of ["cbt","ai"])assert.equal(limitCopy(kind,{...basic,level}).action,null)
 assert.equal(limitCopy("cbt",{...basic,sales:false}).action,null)
 assert.equal(limitCopy("ai",{...basic,ai:1}).action,null)
 assert.equal(limitCopy("study",{...basic,chapters:3},false,2).refreshed,true)
 assert.equal(limitCopy("study",{...basic,level:"Plus",chapters:null},false,2).refreshed,true)
 assert.equal(limitCopy("study",null).action,null)
 assert.equal(limitCopy("study",null,true).action,"Sign in to view plans")
})

test("native dialog from actual helper: focus restored and late summary cannot resurrect closed popup",async()=>{
 const old={document:globalThis.document,location:globalThis.location,window:globalThis.window,HTMLElement:globalThis.HTMLElement,fetch:globalThis.fetch}
 const nodes=new Map()
 class Element{
  constructor(){this.isConnected=true;this.children=new Map();this.handlers={}}
  setAttribute(){}
  append(el){nodes.set(el.id,el)}
  querySelector(selector){if(!this.children.has(selector))this.children.set(selector,new Element());return this.children.get(selector)}
  addEventListener(k,f){this.handlers[k]=f}
  removeAttribute(name){delete this[name]}
  showModal(){this.open=true}
  close(){this.open=false;this.handlers.close?.()}
  remove(){this.isConnected=false;nodes.delete(this.id)}
  focus(){this.focused=true}
 }
 const focus=new Element()
 let complete
 try{
  globalThis.HTMLElement=Element
  globalThis.document={getElementById:id=>nodes.get(id)||null,createElement:()=>new Element(),head:new Element(),body:new Element(),activeElement:focus}
  globalThis.location={href:"https://test.invalid/guide",reload(){}}
  globalThis.window={setInterval}
  globalThis.fetch=()=>new Promise(resolve=>{complete=resolve})
  const pending=openLimitPrompt("cbt")
  const dialog=nodes.get("unibix-limit-notice")
  assert.equal(dialog.open,true)
  assert.equal(dialog.querySelector("a").hidden,true)
  dialog.close()
  complete(new Response(JSON.stringify(basic)))
  assert.equal(await pending,true)
  assert.equal(nodes.has("unibix-limit-notice"),false)
  assert.equal(focus.focused,true)
  globalThis.fetch=async()=>new Response(JSON.stringify(basic))
  assert.equal(await openLimitPrompt("cbt"),true)
  const next=nodes.get("unibix-limit-notice")
  assert.equal(next.querySelector("a").href,"/plus")
  assert.equal(next.querySelector("a").textContent,"Upgrade to UniBix Plus")
  next.close()
 }finally{for(const [k,v] of Object.entries(old)){if(v===undefined)delete globalThis[k];else globalThis[k]=v}}
})

test("real PWA reader next action: confirmed cap, no upsell on 503, progress preserved and full saved guide finishes",async()=>{
 const source=read("public/uni-assets/home.js")
 const part=source.slice(0,source.indexOf("if(directApp&&android){")).replace("await import('/uni-assets/limit-prompt.js')","await Promise.resolve({openLimitPrompt:fixturePrompt})")
 const handlers={},items=new Map(),calls=[]
 const el=()=>({textContent:"",innerHTML:"",classList:{add(){},remove(){}},querySelector(){return null}})
 const elements={"main":el(),"dialog":el(),"#toast":el()}
 let fail=false
 const section=i=>({topic:"Chapter "+i,lesson:"Lesson "+i,example:"Example "+i,detail:[]})
 const preview={slug:"test-guide",code:"ABC 101",title:"Test guide",limited:true,sections:[1,2].map(section)}
 const full={...preview,slug:"full-guide",limited:false,sections:[1,2].map(section)}
 const context=vm.createContext({
  console,URL,Response,AbortSignal,setTimeout:()=>0,clearTimeout(){},setInterval(){},scrollTo(){},Date,
  navigator:{onLine:true,userAgent:"",platform:""},
  location:{origin:"https://preview.invalid",hash:"#read/test-guide"},
  document:{querySelector:q=>elements[q],querySelectorAll:()=>[],addEventListener:(k,f)=>handlers[k]=f,getElementById:()=>null},
  localStorage:{getItem:k=>items.get(k),setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)},
  matchMedia:()=>({matches:false}),
  fetch:async()=>new Response(JSON.stringify(preview),{status:fail?503:200}),
  fixturePrompt:async(kind,current,n)=>{calls.push({kind,current:current(),n});return true}
 })
 context.window=context
 vm.runInContext(part,context)
 await vm.runInContext("revision=1;reader('test-guide',1)",context)
 assert.match(elements.main.innerHTML,/Chapter 1/)
 assert.equal(calls.length,0)
 const click=()=>handlers.click({target:{closest:k=>k==="button"?{dataset:{do:"next"}}:null}})
 click()
 assert.match(elements.main.innerHTML,/Chapter 2/)
 fail=true;click()
 await new Promise(resolve=>setTimeout(resolve,5))
 assert.match(elements["#toast"].textContent,/Couldn’t confirm chapter access/)
 assert.equal(calls.length,0)
 fail=false;click()
 await new Promise(resolve=>setTimeout(resolve,5))
 assert.deepEqual(calls,[{kind:"study",current:true,n:2}])
 assert.equal(context.location.hash,"#read/test-guide")
 assert.equal(Object.values(JSON.parse(items.get("uni.progress.1"))).flat().length,2)
 context.fixtureFull=full
 vm.runInContext("revision++;saved=[fixtureFull];guide=fixtureFull;index=0;chapter()",context)
 context.location.hash="#read/full-guide"
 context.navigator.onLine=false
 click();click()
 assert.equal(context.location.hash,"home")
 assert.equal(calls.length,1)
})

test("real /api/chat POST: typed reserve limit, transient failures, one metered reply and free deterministic lookups",async()=>{
 const raw=read("app/api/chat/route.ts")
 const fn=raw.slice(raw.indexOf("export async function POST")).replace("export async function POST","async function POST")
 .replace('await import("@/lib/revenue/core")','await Promise.resolve(fixtureCore)')
 .replace('await import("@/lib/revenue/meter")','await Promise.resolve(fixtureMeter)')
 let result={error:429},calls=0,legacy=0,direct=false
 const context=vm.createContext({
  console,crypto,process:{env:{UNIBIX_CENTRE_ENABLED:"1"}},TOBIX_SYSTEM_PROMPT:"System fixture",
  NextResponse:{json:(v,init)=>({v,status:init?.status})},
  fixtureCore:{policy:async()=>({ai_meter:true})},
  fixtureMeter:{webSubject:async()=>"server-derived-user",meteredChat:async(who,turns)=>{assert.equal(who,"server-derived-user");assert.equal(turns[0].content,"Question");calls++;return result}},
  convertToModelMessages:async()=>[],
  aiSiteContext:async()=>({prompt:"Fixture context",...(direct?{courseAnswer:"Verified catalogue"}:{})}),
  createUIMessageStream:({execute})=>{const frames=[];execute({writer:{write:f=>frames.push(f)}});return frames},
  createUIMessageStreamResponse:({stream})=>({stream}),
  streamText:()=>{legacy++;return {toUIMessageStreamResponse:()=>({legacy:true})}},
  groq:()=>({}),isGroqQuotaError:()=>false
 })
 const run=vm.runInContext(stripTypeScriptTypes(fn)+"; POST",context)
 const request={json:async()=>({messages:[{role:"user",parts:[{type:"text",text:"Question"}]}]})}
 const denied=await run(request)
 assert.equal(denied.status,429);assert.equal(denied.v.code,"DAILY_AI_LIMIT")
 result={error:503}
 const failure=await run(request)
 assert.equal(failure.status,503);assert.equal(failure.v.code,undefined)
 assert.equal(legacy,0);assert.equal(calls,2)
 result={text:"Generated answer"}
 const success=await run(request)
 assert.equal(success.stream.find(f=>f.type==="text-delta").delta,"Generated answer")
 assert.equal(calls,3)
 direct=true
 const known=await run(request)
 assert.equal(known.stream.find(f=>f.type==="text-delta").delta,"Verified catalogue")
 assert.equal(calls,3)
 direct=false;context.process.env.UNIBIX_CENTRE_ENABLED="0"
 assert.equal((await run(request)).legacy,true)
 assert.equal(legacy,1)
})

test("React entry points use bounded failures and chapter navigation; cached shell includes helper",()=>{
 const cbt=read("app/exam-practice/[id]/exam-attempt-client.tsx")
 assert.match(cbt,/if \(isLimitResponse\(response.status,body,"cbt"\)\)/)
 assert.match(cbt,/void openLimitPrompt\("cbt"\)/)
 const ai=read("app/tobix-ai/page.tsx")
 assert.match(ai,/isLimitResponse\(response.status,body,"ai"\)/)
 assert.match(ai,/openLimitPrompt\("ai",/)
 const reader=read("app/study-resources/guides/[slug]/reader.tsx")
 assert.match(reader,/limited&&index===sections.length/)
 assert.match(reader,/disabled=\{!limited&&page >= sections.length - 1\}/)
 assert.match(read("public/uni-sw.js"),/\/uni-assets\/limit-prompt\.js/)
})
