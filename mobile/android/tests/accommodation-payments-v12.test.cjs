const assert = require("node:assert/strict")
const {readFileSync}=require("node:fs")
const {test}=require("node:test")
const ts=require("typescript")
const vm=require("node:vm")
const uid="11111111-1111-4111-8111-111111111111",other="22222222-2222-4222-8222-222222222222"
const agreement="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", listing="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
const payment="cccccccc-cccc-4ccc-8ccc-cccccccccccc", bank="dddddddd-dddd-4ddd-8ddd-dddddddddddd"
const px={currency:"NGN",rentAmount:72000,platformFee:1000,processingFee:300,vat:5000,totalAmount:78300,
  listerCommission:2000,listerPayout:70000,vatRateBasisPoints:750,snapshot:{currency:"NGN"}}
const identity={userId:uid,email:"verified-student@example.test"}, profile={id:uid,auth_user_id:uid,name:"Student"}
const row={id:agreement,auth_user_id:uid,code:"TBX-TESTV",accommodation_id:listing,accommodation_name:"Verified house",
  group_id:null,session_id:null,slot_number:1,share_amount:72000,agreed_price:72000,negotiated_price:72000,
  status:"active",payment_status:"unpaid",is_verified:true}

function load(path,stubs={},env={}){
  const e={}
  const js=ts.transpileModule(readFileSync(path,"utf8"),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
  vm.runInNewContext(js,{exports:e,require:x=>{
    if(x==="server-only")return {};
    if(x in stubs)return stubs[x];
    if(x.startsWith("node:"))return require(x);
    throw Error(x)
  },URL,Response,Date,process:{env}})
  return e
}
function fake(options={}){
  const rows={agreement_codes:options.agreements??[{...row}],accommodations:[{id:listing,lister_commission_amount:2000}],
    booking_payments:options.payments??[],booking_groups:[],chat_histories:[]}
  const requests=[],provider=[]
  const assertLookup=options.assertLookup??(()=>{})
  const db={from(table){
    const filters=[];let limit=Infinity,patch=null
    const qb={
      select(){return qb},eq(k,x){filters.push(r=>r[k]===x);return qb},is(k,x){filters.push(r=>(r[k]??null)===x);return qb},
      in(k,x){filters.push(r=>x.includes(r[k]));return qb},order(){return qb},limit(n){limit=n;return qb},
      update(p){patch=p;return qb},then(next){return Promise.resolve(exec(false)).then(next)},
      maybeSingle(){return Promise.resolve(exec(true))}
    }
    function exec(one){
      assertLookup(table)
      const list=rows[table].filter(r=>filters.every(f=>f(r))).slice(0,limit)
      if(patch)list.forEach(r=>Object.assign(r,patch))
      return {data:one?(list[0]??null):list,error:null}
    }
    return qb
  },async rpc(name,body){
    requests.push({name,body})
    if(options.reserveResult)return {data:options.reserveResult,error:null}
    const exists=rows.booking_payments.some(p=>p.agreement_code_id===body.p_agreement&&["pending","awaiting_receipt"].includes(p.status))
    if(exists)return {data:{state:"existing"},error:null}
    rows.booking_payments.push({id:payment,agreement_code_id:body.p_agreement,person_code:row.code,status:body.p_provider==="korapay"?"pending":"awaiting_receipt",
      provider:body.p_provider,amount:body.p_amount,currency:"NGN",paystack_reference:body.p_reference,authorization_url:null})
    return {data:{state:"reserved",id:payment},error:null}
  }}
  const {accommodationPaymentsApi}=load("website/lib/unibix/accommodation-payments-v12.ts",{
    "./housing-receipt":load("website/lib/unibix/housing-receipt.ts"),
    "./identity":{uidPattern:/^[a-f0-9-]{36}$/},
    "@/lib/agreement-code":{detectAgreedRent:()=>null},
    "@/lib/korapay":{korapayConfigured:()=>!options.unconfigured,initializeKorapayCharge:async b=>{
      provider.push(b)
      if(options.timeout)throw Error("Provider unavailable")
      return {reference:b.reference,amount:options.badProviderAmount?b.amount+1:b.amount,currency:"NGN",
        checkout_url:options.badProviderUrl?"https://checkout.korapay.com.example.test/reference-test/pay":"https://checkout.korapay.com/reference-test/pay"}
    }},
    "@/lib/payment-pricing":{calculatePricing:()=>px,calculateSharedPricing:()=>px,getActiveFeeSettings:async()=>({})},
    "@/lib/payment-routing":{resolvePaymentRoute:async()=>({provider:options.bank?"bank_transfer":"korapay",
      bankAccount:options.bank?{id:bank}:null,pricing:px})},
  },options.off?{}:{UNIBIX_ACCOMMODATION_PAYMENTS_ENABLED:"1"})
  return {call:(action,input={},who=identity,owner=profile)=>accommodationPaymentsApi(db,who,owner,action,input),requests,provider,rows}
}
const list="accommodation-payment-list",review="accommodation-payment-review",checkout="accommodation-payment-checkout"
const intent={bookingId:agreement,expectedTotal:px.totalAmount,confirm:true}

test("listing and review never adopt a student's mutable email, code or another authenticated owner's row", async()=>{
  const f=fake({agreements:[{...row,auth_user_id:other,occupant_email:identity.email},{...row,id:listing,auth_user_id:null,occupant_email:identity.email}]})
  assert.deepEqual(await (await f.call(list,{owner:other})).json(),{items:[]})
  assert.equal((await f.call(review,{bookingId:agreement,owner:other,code:row.code})).status,404)
  assert.equal((await f.call(checkout,intent)).status,404)
  assert.equal((await f.call(list,{},identity,{...profile,auth_user_id:other})).status,403)
  assert.equal(f.provider.length,0)
})
test("provider authorization happens only after exact review, explicit confirmation and atomic reservation", async()=>{
  const f=fake()
  const q=await (await f.call(review,{bookingId:agreement,amount:1,payerEmail:"forged@example.test"})).json()
  assert.deepEqual(q,{id:agreement,code:row.code,title:row.accommodation_name,status:"unpaid",quote:{
    currency:"NGN",rent:72000,platformFee:1000,processingFee:300,vat:5000,total:78300},checkoutEnabled:true})
  assert.equal((await f.call(checkout,{...intent,confirm:false})).status,400)
  assert.equal((await f.call(checkout,{...intent,expectedTotal:1})).status,409)
  assert.equal(f.requests.length,0)
  assert.equal(f.provider.length,0)
  const result=await f.call(checkout,{...intent,payerEmail:"forged@example.test",p_owner:other})
  assert.equal(result.status,200)
  assert.deepEqual(await result.json(),{url:"https://checkout.korapay.com/reference-test/pay",total:78300})
  assert.equal(f.requests[0].name,"unibix_reserve_accommodation_payment")
  assert.equal(f.requests[0].body.p_owner,uid)
  assert.equal(f.provider[0].email,identity.email)
  assert.equal(f.provider[0].amount,78300)
  assert.equal((await f.call(checkout,intent)).status,200)
  assert.equal(f.provider.length,1)
})
test("reservation contention, provider mismatch or timeout cannot create a second payable link",async()=>{
  for(const scenario of [{reserveResult:{state:"existing"}},{badProviderAmount:true},{badProviderUrl:true},{timeout:true}]){
    const f=fake(scenario)
    assert.equal((await f.call(checkout,intent)).status,409)
    assert.equal((await f.call(checkout,intent)).status,409)
    assert.ok(f.provider.length<=1)
    assert.ok(f.rows.booking_payments.every(x=>!x.authorization_url))
  }
})
test("verified settlement is server-derived; bank flows remain first-party and don't initialize Kora",async()=>{
  const paid={...row,payment_status:"paid"}
  const verify=fake({agreements:[paid]})
  assert.equal((await (await verify.call(review,{bookingId:agreement,paid:true})).json()).status,"verifying")
  verify.rows.booking_payments.push({id:payment,agreement_code_id:agreement,person_code:row.code,status:"paid",currency:"NGN",amount:78300,paid_at:"2026-12-07T00:00:00Z"})
  verify.rows.booking_payments[0].person_code="TBX-OTHER"
  assert.equal((await (await verify.call(review,{bookingId:agreement})).json()).status,"verifying")
  verify.rows.booking_payments[0].person_code=row.code
  assert.equal((await (await verify.call(review,{bookingId:agreement})).json()).status,"paid")
  assert.equal((await verify.call(checkout,intent)).status,409)
  const f=fake({bank:true})
  assert.deepEqual(await (await f.call(checkout,intent)).json(),{url:"https://tobixfuoye.com.ng/payment/bank/"+payment,total:78300})
  assert.equal(f.provider.length,0)
  assert.equal(f.requests[0].body.p_bank,bank)
})
test("rollout disabled, missing Kora config or differently priced attempt fails closed",async()=>{
  const unconfigured=fake({unconfigured:true})
  assert.equal((await unconfigured.call(checkout,intent)).status,503)
  assert.equal(unconfigured.requests.length,0)
  const f=fake({off:true})
  assert.equal((await (await f.call(review,{bookingId:agreement})).json()).checkoutEnabled,false)
  assert.equal((await f.call(checkout,intent)).status,503)
  const stale=fake({payments:[{id:payment,agreement_code_id:agreement,person_code:row.code,status:"pending",provider:"korapay",currency:"NGN",
    amount:78000,authorization_url:"https://checkout.korapay.com/reference-test/pay"}]})
  assert.equal((await (await stale.call(review,{bookingId:agreement})).json()).status,"needs-review")
  assert.equal((await stale.call(checkout,intent)).status,409)
  assert.equal(stale.provider.length,0)
})
test("native parsers match booking and sum, and allow only canonical provider or bank checkout",()=>{
  const {toReview,checkoutLink}=load("src/accommodation-payments/model.ts")
  const q={currency:"NGN",rent:72000,platformFee:1000,processingFee:300,vat:5000,total:78300}
  const expected={...row,title:row.accommodation_name,status:"unpaid",quote:q,checkoutEnabled:true}
  assert.equal(toReview(expected,agreement).quote.total,78300)
  assert.equal(toReview(expected,other),null)
  assert.equal(toReview({...expected,quote:{...q,total:1}},agreement),null)
  assert.equal(checkoutLink({url:"https://checkout.korapay.com/reference-test/pay",total:78300},78300),"https://checkout.korapay.com/reference-test/pay")
  assert.equal(checkoutLink({url:"https://tobixfuoye.com.ng/payment/bank/"+payment,total:78300},78300),"https://tobixfuoye.com.ng/payment/bank/"+payment)
  for(const url of ["https://checkout.korapay.com.example.test/reference-test/pay","https://user@checkout.korapay.com/reference-test/pay",
    "https://checkout.korapay.com/reference-test/pay?next=anything","http://checkout.korapay.com/reference-test/pay",
    "https://checkout.korapay.com/reference-test/pay#other","https://tobixfuoye.com.ng/payment/bank/unknown","https://tobixfuoye.com.ng/booking/"+payment]){
    assert.equal(checkoutLink({url,total:78300},78300),null)
  }
  assert.equal(checkoutLink({url:"https://checkout.korapay.com/reference-test/pay",total:1},78300),null)
})

let PGlite
try{({PGlite}=require(process.env.UNIBIX_PGLITE_PATH||"../../.unibix-test-tooling/node_modules/@electric-sql/pglite"))}catch{}
test("draft Postgres reservation validates owner and quote basis and protects every channel from a second active row",
  {skip:!PGlite},async()=>{
    const db=new PGlite()
    try{
      await db.exec(`
        create role anon; create role authenticated; create role service_role;
        create table public.agreement_codes(id uuid primary key,auth_user_id uuid,
          code text,accommodation_id uuid,group_id uuid,slot_number integer,share_amount integer,
          agreed_price integer,negotiated_price integer,is_verified boolean,status text,payment_status text,paid_at timestamptz,total_paid integer);
        create table public.booking_groups(id uuid primary key,accommodation_id uuid,status text,expires_at timestamptz,
          total_price integer,max_occupants integer);
        create table public.payment_bank_accounts(id uuid primary key,is_active boolean);
        create table public.booking_payments(id uuid primary key default gen_random_uuid(),agreement_code_id uuid,group_id uuid,person_code text,
          amount integer,rent_amount integer,platform_fee integer,vat_amount integer,processing_fee integer,
          lister_commission integer,lister_payout integer,currency text,payment_method text,provider text,paystack_reference text,
          payer_email text,payer_name text,bank_account_id uuid,status text,receipt_status text,pricing_snapshot jsonb,metadata jsonb,paid_at timestamptz);
        create table public.payment_webhook_events(provider text,event_id text,reference text,payload jsonb,processed_at timestamptz,
          unique(provider,event_id));
        insert into public.agreement_codes values ('${agreement}','${uid}','TBX-TESTV','${listing}',null,1,72000,72000,72000,true,'active','unpaid',null,0);
        insert into public.payment_bank_accounts values ('${bank}',true);
      `)
      await db.exec(readFileSync("website/scripts/303_unibix_accommodation_payment_reservation.sql","utf8"))
      const fn="public.unibix_reserve_accommodation_payment"
      const basis={accommodation:listing,group:null,share:72000,agreed:72000,negotiated:72000,slot:1,groupTotal:null,occupants:null}
      const input=(owner=uid,b=basis,amount=78300)=>[owner,agreement,amount,72000,1000,5000,300,2000,70000,
        "bank_transfer",bank,null,JSON.stringify({currency:"NGN"}),JSON.stringify(b),identity.email,profile.name]
      const st="select "+fn+"("+input().map((_,i)=>"$"+(i+1)).join(",")+") state"
      const run=async a=>(await db.query(st,a)).rows[0].state
      assert.equal((await run(input(other))).state,"not_found")
      assert.equal((await run(input(uid,{...basis,share:1}))).state,"repriced")
      assert.equal((await run(input(uid,basis,1))).state,"not_payable")
      await db.exec("update public.agreement_codes set is_verified=false")
      assert.equal((await run(input())).state,"not_payable")
      await db.exec("update public.agreement_codes set is_verified=true")
      const reserved=await run(input())
      assert.equal(reserved.state,"reserved")
      assert.equal((await run(input())).state,"existing")
      await assert.rejects(db.query("insert into public.booking_payments(agreement_code_id,status) values ($1,'pending')",[agreement]),/duplicate key/)
      const table=(await db.query("select status,payment_method,amount from public.booking_payments")).rows
      assert.deepEqual(table,[{status:"awaiting_receipt",payment_method:"bank_transfer",amount:78300}])
      const privileges=(await db.query(`select
        has_function_privilege('anon','${fn}(uuid,uuid,integer,integer,integer,integer,integer,integer,integer,text,uuid,text,jsonb,jsonb,text,text)','EXECUTE') anon,
        has_function_privilege('authenticated','${fn}(uuid,uuid,integer,integer,integer,integer,integer,integer,integer,text,uuid,text,jsonb,jsonb,text,text)','EXECUTE') student,
        has_function_privilege('service_role','${fn}(uuid,uuid,integer,integer,integer,integer,integer,integer,integer,text,uuid,text,jsonb,jsonb,text,text)','EXECUTE') service`)).rows[0]
      assert.deepEqual(privileges,{anon:false,student:false,service:true})
      // An unsuccessful verification does not consume the event. A valid retry
      // reconciles payment+agreement in a single step, repeated safely.
      await db.query("update public.booking_payments set status='pending',provider='korapay',paystack_reference=$1 where id=$2",
        ["TBX-KORA-"+payment,reserved.id])
      const settle=async (ref,total,currency)=>(await db.query(
        "select public.unibix_reconcile_korapay_booking($1,$2,$3,$4) state",[reserved.id,ref,total,currency])).rows[0].state
      assert.equal(await settle("TBX-KORA-"+other,78300,"NGN"),"unknown")
      assert.equal(await settle("TBX-KORA-"+payment,1,"NGN"),"mismatch")
      assert.equal(await settle("TBX-KORA-"+payment,78300,"USD"),"mismatch")
      assert.equal(await settle("TBX-KORA-"+payment,78300,"NGN"),"paid")
      assert.equal(await settle("TBX-KORA-"+payment,78300,"NGN"),"already")
      assert.equal((await db.query("select total_paid from agreement_codes where id=$1",[agreement])).rows[0].total_paid,78300)
      assert.equal((await db.query("select count(*)::int n from payment_webhook_events")).rows[0].n,1)

    }finally{await db.close()}
  })
