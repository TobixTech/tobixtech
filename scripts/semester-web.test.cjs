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
 const data={standard:4000,months:6,daily_usd:1,monthly_usd:5}
 const list={select(){return this},order(){return this},range(){return this},overrideTypes(){return {data:[]}},single(){return {data}}}
 const Revenue=compile("app/admin/unibix/revenue.tsx",{
   "next/navigation":{},"next/cache":{},"./admin-access":{requireUniBixAdmin:async()=>{if(!staff)throw Error("Forbidden")}},
   "@/lib/revenue/core":{ready:()=>true,previewOnly:()=>false},"@/lib/revenue/service":{},"@/lib/revenue/payments":{},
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
   Overview:/90% threshold reached/,Activation:/Plus subscriptions/,Students:/Adjust student access/,Access:/Semester pass/,Departments:/voluntary invitation/,Costs:/Record expense/,
   Payments:/No entries/,Audit:/No entries/,Rentals:/No entries/
 }))assert.match(await render(tab),pattern)
})

test("KoraPay Plus checkout uses naira and checks the owner, charge and exact amount before granting access",async()=>{
 const ref="UBP-KORA-"+crypto.randomUUID()
 const url="https://checkout.korapay.com/abcdefghijk/pay"
 let captured,settled,lookups=0
 const tx={reference:ref,status:"success",currency:"NGN",amount:"2500.00",amountPaid:2500,fee:"37.50"}
 const order={ref,status:"pending",amount:2500,months:6}
 const db={
  from(table){
   assert.equal(table,"plus_ledger")
   return {select(){return this},update(){return this},eq(k,v){this[k]=v;return this},
    maybeSingle(){return {data:this.owner_id==="other"?null:order}}}
  },
  rpc(name,args){
   if(name==="plus_checkout")return {data:order}
   assert.equal(name,"plus_settle")
   settled=args
   return {data:true}
  }
 }
 const api=compile("lib/revenue/payments.ts",{"server-only":{},"@/lib/supabase/service":{createServiceClient:()=>db},
  "@/lib/korapay":{initializeKorapayCharge:async input=>{captured=input;return {checkout_url:url,reference:ref,currency:"NGN"}},
   queryKorapayCharge:async()=>{lookups++;return tx}}},{UNIBIX_CHECKOUT_ORIGIN:"https://preview.example.test"})
 assert.throws(()=>api.checkoutURL("https://checkout.korapay.com.evil.test/abcdefghijk/pay"))
 assert.throws(()=>api.checkoutURL("https://name@checkout.korapay.com/abcdefghijk/pay"))
 await assert.rejects(api.checkout("owner","student@example.test",1,6),/Quote changed/)
 assert.equal(captured,undefined)
 assert.equal((await api.checkout("owner","student@example.test",2500,6)).url,url)
 assert.equal(captured.amount,2500)
 assert.equal(captured.notificationUrl,"https://preview.example.test/api/korapay/webhook")
 assert.equal(captured.redirectUrl,"https://preview.example.test/plus?payment="+ref)
 await api.checkout("owner","student@example.test",2500,6,true)
 assert.equal(captured.redirectUrl,"https://app.unibix.com.ng/plus?payment="+ref)
 assert.equal(captured.notificationUrl,"https://preview.example.test/api/korapay/webhook")
 assert.equal(await api.verify(ref,"other"),false)
 assert.equal(await api.verify(ref,undefined,2000),false)
 assert.equal(lookups,0)
 for(const [key,value] of Object.entries({reference:"wrong",status:"pending",currency:"USD",amount:"2500.01",amountPaid:2499,fee:-1})){
   const original=tx[key];tx[key]=value
   assert.equal(await api.verify(ref,"owner"),false)
   tx[key]=original
 }
 assert.equal(settled,undefined)
 assert.equal(await api.verify(ref,"owner"),true)
 assert.deepEqual(settled,{p_ref:ref,p_amount:250000,p_tx:ref,p_fee:3750})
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
