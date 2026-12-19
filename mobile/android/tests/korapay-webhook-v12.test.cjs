const assert=require("node:assert/strict")
const {test}=require("node:test")
const {readFileSync}=require("node:fs")
const ts=require("typescript")
const vm=require("node:vm")
const crypto=require("node:crypto")
const secret="fake-merchant-verification-key"
const webhookSecret="fake-webhook-key"
const payment="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",booking="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
const ref="TBX-KORA-cccccccc-cccc-4ccc-8ccc-cccccccccccc"
const otherRef="TBX-KORA-dddddddd-dddd-4ddd-8ddd-dddddddddddd"
const amount=78300
const signedData={reference:ref,payment_reference:ref,currency:"NGN",amount,status:"success",fee:150}
function load(path,stubs={},fetcher=fetch){
  const js=ts.transpileModule(readFileSync(path,"utf8"),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText
  const exports={}
  vm.runInNewContext(js,{exports,require:x=>x in stubs?stubs[x]:require(x),Buffer,Request,Response,URL,AbortSignal,
    fetch:fetcher,process:{env:{KORAPAY_WEBHOOK_SECRET:webhookSecret,KORAPAY_SECRET_KEY:secret}}})
  return exports
}
function signature(data){
  return crypto.createHmac("sha256",webhookSecret).update(JSON.stringify(data)).digest("hex")
}
function request(data=signedData,signatureOverride=signature(data),event="charge.success"){
  return new Request("https://tobixfuoye.com.ng/api/korapay/webhook",{
    method:"POST",headers:{"x-korapay-signature":signatureOverride},body:JSON.stringify({event,data}),
  })
}
function fixture({recordStatus="pending",ownedRef=ref,providerStatus="success",providerAmount=amount,providerPaid=amount,providerCurrency="NGN",providerRef=ref,
  rowCurrency="NGN",rowAmount=amount,settleErrorFirst=false,providerErrorFirst=false,settledResult="paid"}={}){
  const checks=[],calls=[],lookups=[]
  const provider=async(url,init)=>{
    checks.push({url,init})
    if(providerErrorFirst&&checks.length===1)return new Response("",{status:502})
    return Response.json({status:true,data:{reference:providerRef,status:providerStatus,
      amount:(providerAmount===null?undefined:String(providerAmount)+".00"),amount_paid:(providerPaid===null?undefined:String(providerPaid)+".00"),currency:providerCurrency}})
  }
  const kora=load("website/lib/korapay.ts",{},provider)
  const data={id:payment,agreement_code_id:booking,status:recordStatus,provider:"korapay",paystack_reference:ownedRef,amount:rowAmount,currency:rowCurrency}
  const db={from(table){
    const filters={}
    const query={select(){return query},eq(k,v){filters[k]=v;return query},async maybeSingle(){
      lookups.push({table,filters})
      return {data:filters.provider===data.provider&&filters.paystack_reference===data.paystack_reference?data:null,error:null}
    }}
    return query
  },async rpc(name,args){
    calls.push({name,args})
    if(settleErrorFirst&&calls.length===1)return {data:null,error:{}}
    return {data:calls.length>1&&settledResult==="paid"?"already":settledResult,error:null}
  }}
  const {POST}=load("website/app/api/korapay/webhook/route.ts",{
    "@/lib/korapay":kora,"@/lib/supabase/service":{createServiceClient:()=>db},
  })
  return {POST,checks,calls,lookups,kora}
}
test("signature is HMAC over only JSON-stringified data; tamper, wrong envelope MAC and unsigned requests are rejected",async()=>{
  const f=fixture()
  const envelope=signature({event:"charge.success",data:signedData})
  assert.equal((await f.POST(request({...signedData,amount:amount+1},signature(signedData)))).status,401)
  assert.equal((await f.POST(request(signedData,envelope))).status,401)
  assert.equal((await f.POST(request(signedData,"no"))).status,401)
  assert.equal(f.lookups.length,0)
  assert.equal(f.kora.verifyKorapaySignature(JSON.stringify(signedData),signature(signedData)),true)
})
test("requires signed success, consistent merchant reference, present exact positive amount and currency",async()=>{
  const f=fixture()
  assert.equal((await f.POST(request(signedData,undefined,"refund.success"))).status,200)
  assert.equal((await f.POST(request({...signedData,status:"failed"}))).status,200)
  for(const bad of [
    {...signedData,amount:undefined},{...signedData,amount:0},{...signedData,amount:"invalid"},
    {...signedData,currency:undefined},{...signedData,currency:"KES"},
    {...signedData,amount_expected:amount-1},{...signedData,payment_reference:otherRef},
  ]) assert.equal((await f.POST(request(bad))).status,409)
  assert.equal(f.lookups.length,0)
  assert.equal(f.checks.length,0)
})
test("known merchant checkout is independently verified at Kora before a scoped atomic settlement",async()=>{
  const f=fixture()
  const result=await f.POST(request())
  assert.equal(result.status,200)
  assert.deepEqual(await result.json(),{received:true})
  assert.deepEqual(f.lookups[0],{table:"booking_payments",filters:{provider:"korapay",paystack_reference:ref}})
  assert.equal(f.checks[0].url,"https://api.korapay.com/merchant/api/v1/charges/"+ref)
  assert.equal(f.checks[0].init.redirect,"error")
  assert.equal(f.checks[0].init.method??"GET","GET")
  assert.equal(f.checks[0].init.headers.Authorization,"Bearer "+secret)
  assert.deepEqual(JSON.parse(JSON.stringify(f.calls[0])),{name:"unibix_reconcile_korapay_booking",args:{
    p_payment:payment,p_reference:ref,p_amount:amount,p_currency:"NGN",
  }})
})
test("unknown references and under/over/missing provider-owned values never settle",async()=>{
  const unknown=fixture({ownedRef:otherRef})
  // Retry if checkout has not committed yet. Never settle a missing row.
  assert.equal((await unknown.POST(request())).status,503)
  assert.equal(unknown.checks.length,0)
  assert.equal(unknown.calls.length,0)
  for(const discrepancy of [{rowAmount:amount-1},{rowCurrency:"USD"},{providerPaid:null},{providerRef:otherRef},
    {providerAmount:amount+1},{providerPaid:amount-1},{providerCurrency:"USD"}]){
    const f=fixture(discrepancy)
    assert.equal((await f.POST(request())).status,409)
    assert.equal(f.calls.length,0)
  }
  const polling=fixture({providerStatus:"pending"})
  assert.equal((await polling.POST(request())).status,503)
  assert.equal(polling.calls.length,0)
})
test("transient verification and settlement errors leave delivery retryable, and replay is harmless",async()=>{
  const f=fixture({settleErrorFirst:true,providerErrorFirst:true})
  assert.equal((await f.POST(request())).status,503)
  assert.equal(f.calls.length,0)
  assert.equal((await f.POST(request())).status,503)
  assert.equal((await f.POST(request())).status,200)
  assert.equal((await f.POST(request())).status,200)
  assert.equal(f.calls.length,3)
})
test("checkout callback does not read query parameters or assert success",()=>{
  const s=readFileSync("website/app/payment/success/page.tsx","utf8")
  assert.ok(!s.includes("searchParams"))
  assert.match(s,/does not confirm payment/i)
  assert.match(s,/index: false/)
})
