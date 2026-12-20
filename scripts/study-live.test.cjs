// No live backend or network: simulate a private Supabase wake-up frame.
const {test}=require("node:test")
const assert=require("node:assert/strict")
const fs=require("node:fs")
const ts=require("typescript")
for(const platform of ["android","ios"])test(platform+" listens privately, ignores other accounts and closes on exit",async()=>{
 const src=fs.readFileSync("mobile/"+platform+"/src/official/gateway.ts","utf8")
 const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
 let socket,wakes=0,join
 class FakeSocket{
   constructor(url){socket=this;this.url=url}
   send(frame){join=JSON.parse(frame)}
   close(){this.closed=true;this.onclose?.()}
 }
 const exports={}
 new Function("exports","require","WebSocket",js)(exports,()=>({}),FakeSocket)
 const gateway=new exports.SchoolGateway("sb_publishable_mock_key_only")
 gateway.access=async()=>"mock-access-token"
 const channel="study:00000000-0000-4000-8000-000000000001"
 const stop=gateway.watchStudy(channel,()=>wakes++)
 try{
   await new Promise(resolve=>setImmediate(resolve))
   socket.onopen()
   assert.equal(join.event,"phx_join")
   assert.equal(join.payload.config.private,true)
   assert.equal(join.payload.access_token,"mock-access-token")
   assert.ok(!socket.url.includes("mock-access-token"))
   const signal=topic=>socket.onmessage({data:JSON.stringify({event:"broadcast",topic,payload:{event:"refresh"}})})
   signal("realtime:other");assert.equal(wakes,0)
   signal("realtime:"+channel);assert.equal(wakes,1)
   stop();signal("realtime:"+channel);assert.equal(wakes,1)
   assert.equal(socket.closed,true)
 }finally{stop()}
})
