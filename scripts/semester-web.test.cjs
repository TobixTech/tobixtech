const {test}=require("node:test")
const assert=require("node:assert/strict")
const {readFileSync}=require("node:fs")
const {renderToStaticMarkup}=require("react-dom/server")
const ts=require("typescript")

function compile(path,modules,env={},fetchImpl) {
 const mod={exports:{}}
 const source=ts.transpileModule(readFileSync(path,"utf8"),{
   fileName:path,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}
 }).outputText
 const load=name=>{
   if(name==="react/jsx-runtime")return require(name)
   assert.ok(name in modules,"Missing dependency "+name)
   return modules[name]
 }
 new Function("exports","require","process","fetch",source)(mod.exports,load,{env},fetchImpl)
 return mod.exports
}

test("Revenue Centre checks staff access before reading any metrics and renders every panel",async()=>{
 let staff=false,reads=0
 const data={daily_usd:1,monthly_usd:5}
 const list={select(){return this},order(){return this},range(){return this},overrideTypes(){return {data:[]}},single(){return {data}}}
 const Revenue=compile("app/admin/unibix/revenue.tsx",{
   "next/navigation":{},"next/cache":{},"./admin-access":{requireUniBixAdmin:async()=>{if(!staff)throw Error("Forbidden")}},
   "@/lib/revenue/core":{ready:()=>true},"@/lib/revenue/service":{},"@/lib/revenue/payments":{},
   "@/lib/supabase/service":{createServiceClient:()=>{
     reads++
     return {from:()=>list,rpc:()=>({data:{gross:4000,fees:60,costs:200,net:3740,daily:0.92,monthly:2}})}
   }}
 }).default
 const render=async tab=>renderToStaticMarkup(await Revenue({query:Promise.resolve({tab})}))
 await assert.rejects(render("Overview"),/Forbidden/)
 assert.equal(reads,0)
 staff=true
 for(const [tab,pattern] of Object.entries({
   Overview:/90% threshold reached/,Access:/Semester pass/,Departments:/voluntary invitation/,Costs:/Record expense/,
   Payments:/No entries/,Audit:/No entries/,Rentals:/No entries/
 }))assert.match(await render(tab),pattern)
})

test("Plus checkout rejects lookalike domains and mismatched reversals never call settlement",async()=>{
 let writes=0
 const api=compile("lib/revenue/payments.ts",{"server-only":{},"@/lib/supabase/service":{createServiceClient:()=>({rpc:()=>{writes++;return {data:true}}})}})
 assert.throws(()=>api.checkoutURL("https://checkout.paystack.com.evil.test/start"))
 assert.throws(()=>api.checkoutURL("https://name@checkout.paystack.com/start"))
 assert.equal(api.checkoutURL("https://checkout.paystack.com/start"),"https://checkout.paystack.com/start")
 const refund={currency:"NGN",status:"processed",amount:250000,transaction:{id:77}}
 const ref="UBP-"+crypto.randomUUID()
 assert.equal(await api.reverse(ref,{...refund,currency:"USD"}),false)
 assert.equal(await api.reverse(ref,{...refund,status:"pending"}),false)
 assert.equal(await api.reverse("TBX-1234",refund),false)
 assert.equal(writes,0)
 assert(await api.reverse(ref,refund))
 assert.equal(writes,1)
})

test("reward intents stay disabled without provider configuration",async()=>{
 const api=compile("lib/revenue/rewards.ts",{"server-only":{},"node:crypto":require("node:crypto")})
 assert.equal(api.rewardIntent(crypto.randomUUID(),"bonus_set"),null)
 assert.equal(await api.confirmedReward("https://example.test?custom_data=foo"),null)
})

test("signed rewarded callbacks bind to the selected student, unit and benefit",async()=>{
 const crypto=require("node:crypto")
 const {publicKey,privateKey}=crypto.generateKeyPairSync("ec",{namedCurve:"prime256v1"})
 const pem=publicKey.export({type:"spki",format:"pem"})
 const api=compile("lib/revenue/rewards.ts",{"server-only":{},"node:crypto":crypto},
   {UNIBIX_REWARDS_READY:"1",UNIBIX_REWARD_SECRET:crypto.randomUUID(),UNIBIX_REWARDED_UNIT:"1234"},
   async()=>Response.json({keys:[{keyId:123,pem}]}))
 const student=crypto.randomUUID()
 const claim=api.rewardIntent(student,"bonus_guide")
 const text="ad_unit=1234&custom_data="+claim+"&transaction_id=abc&timestamp="+Date.now()
 const sig=crypto.sign("sha256",Buffer.from(text),privateKey).toString("base64url")
 const callback="https://example.test/?"+text+"&signature="+sig+"&key_id=123"
 const result=await api.confirmedReward(callback)
 assert.equal(result.owner,student)
 assert.equal(result.kind,"bonus_guide")
 assert.equal(await api.confirmedReward(callback.replace("abc","def")),null)
 assert.equal(await api.confirmedReward(callback.replace("1234","1235")),null)
})
