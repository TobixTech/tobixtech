const {test}=require("node:test")
const assert=require("node:assert/strict")
const {PGlite}=require("@electric-sql/pglite")
const {readFileSync}=require("node:fs")
const ts=require("typescript")
const uid=crypto.randomUUID()
const ref=()=>"UBP-KORA-"+crypto.randomUUID()
const schema=readFileSync("supabase/migrations/20261221000200_semester_centre.sql","utf8")
const migration=readFileSync("supabase/migrations/20261222132930_plus_checkout_expiry.sql","utf8")
const replayMigration=readFileSync("supabase/migrations/20261222141000_plus_expiry_scheduler_replay.sql","utf8")
test("expiry claims only aged unpaid Plus money; stale claims and paid races cannot cancel, late funds settle once",async()=>{
 const db=new PGlite()
 try{
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
  create schema auth;create table auth.users(id uuid,email_confirmed_at timestamptz,deleted_at timestamptz,is_anonymous boolean default false);
  create table auth.sessions(id uuid,user_id uuid,created_at timestamptz);
  create table unibix_owned_booking_requests(owner_uid uuid,listing_id uuid,accepted_rent int,state text);create table accommodations(id uuid primary key);
  create table user_profiles(id uuid primary key,auth_user_id uuid);
  create table exam_attempts(id uuid primary key default gen_random_uuid(),profile_id uuid,exam_id uuid,status text);
  insert into auth.users values('${uid}',now()-interval '1 year');`)
  await db.exec(schema);await db.exec(migration)
  const q=async(sql,...args)=>(await db.query(sql,args)).rows
  const one=async(sql,...args)=>(await q("select "+sql+" as val",...args))[0].val
  const upsert=async({age='13 hours',status='pending',kind='standard',paid=false,url=true}={})=>{
   const r=ref()
   await q("insert into plus_ledger(ref,owner_id,amount,months,kind,status,created_at,paid_at,transaction_id,url) values($1,$2,2500,6,$3,$4,now()-$5::interval,case when $6 then now() end,case when $6 then $1 end,case when $7 then 'https://checkout.korapay.com/abcdefghijk/pay' end)",r,uid,kind,status,age,paid,url)
   return r
  }
  const old=await upsert(), next=await upsert({url:false}), late=await upsert(), race=await upsert()
  const fresh=await upsert({age:'11 hours 59 minutes'}), paid=await upsert({status:'paid',paid:true})
  await upsert({kind:'grant'});await upsert({status:'refunded',paid:true});await upsert({status:'failed'})
  for(const role of ["anon","authenticated"]){
   await db.exec("set role "+role)
   await assert.rejects(q("select * from public.plus_claim_checkout_expiry(4)"),/permission denied/)
   await assert.rejects(one("public.plus_cancel_unpaid_checkout($1,$2,2500,false)",old,uid),/permission denied/)
   await db.exec("reset role")
  }
  await db.exec("set role service_role")
  const claim=await q("select * from public.plus_claim_checkout_expiry(99)")
  assert.equal(claim.length,4)
  assert.deepEqual(new Set(claim.map(x=>x.ref)),new Set([old,next,late,race]))
  assert.equal((await q("select * from public.plus_claim_checkout_expiry(4)")).length,0)
  const lease=r=>claim.find(x=>x.ref===r).lease
  const cancel=(r,l=lease(r),amount=2500,missing=false)=>one("public.plus_cancel_unpaid_checkout($1,$2,$3,$4)",r,l,amount,missing)
  const settle=(r,amount=250000,tx=r,fee=100)=>one("public.plus_settle($1,$2,$3,$4)",r,amount,tx,fee)
  assert.equal(await cancel(old,uid),false);assert.equal(await cancel(old,lease(old),1),false)
  assert.equal(await cancel(old,lease(old),2500,true),false) // known link; missing isn't proof
  assert.equal(await cancel(fresh,lease(old)),false)
  assert.equal(await settle(race),true);assert.equal(await cancel(race),false)
  assert.equal(await cancel(old),true)
  assert.equal(await cancel(next,lease(next),2500,true),true)
  assert.equal(await cancel(old),false)
  assert.equal(await settle(old,1),false);assert.equal(await settle(old,250000,old,-1),false)
  assert.equal(await settle(old),true)
  const first=await q("select expires::text,cancelled_at::text,paid_at::text from plus_ledger where ref=$1",old)
  assert.ok(first[0].cancelled_at);assert.ok(first[0].paid_at)
  assert.equal(await settle(old),true);assert.deepEqual(await q("select expires::text,cancelled_at::text,paid_at::text from plus_ledger where ref=$1",old),first)
  assert.equal(await settle(old,250000,"another"),false)
  assert.equal((await q("select status from plus_ledger where ref=$1",paid))[0].status,"paid")
  await q("update plus_ledger set expiry_next_check_at=now()-interval '1 minute' where ref=$1",late)
  assert.equal(await cancel(late),false)
  const c2=(await q("select * from plus_claim_checkout_expiry(4)"))[0]
  assert.equal(c2.ref,late);assert.notEqual(c2.lease,lease(late))
  assert.equal(await cancel(late),false);assert.equal(await cancel(late,c2.lease),true)
 }finally{await db.close()}
})
function compile(path,modules,env={},fetchImpl){
 const mod={exports:{}}
 const source=ts.transpileModule(readFileSync(path,"utf8"),{fileName:path,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText
 new Function("exports","require","process","fetch",source)(mod.exports,name=>{assert.ok(name in modules,"Missing dependency "+name);return modules[name]},{env},fetchImpl)
 return mod.exports
}
test("no-cash provider statuses cancel; paid reconciles; uncertain or partial remains pending",async()=>{
 const make=()=>({ref:ref(),amount:2500,has_checkout:true,lease:crypto.randomUUID()})
 class Missing extends Error{}
 const checks=[
  ["cancel",{status:"pending",amountPaid:0}],["cancel",{status:"failed",amountPaid:"0.00"}],
  ["cancel",{status:"expired",amountPaid:0}],["paid",{status:"success",amountPaid:2500}],
  ["deferred",{status:"pending",amountPaid:1}],["deferred",{status:"processing",amountPaid:0}],
  ["deferred",{status:"success",amountPaid:2499}],["deferred",{status:"pending",amountPaid:null}],
  ["deferred",{status:"pending",amountPaid:0,currency:"USD"}],["deferred",{status:"pending",amountPaid:0,reference:"wrong"}],
  ["deferred",{error:Error("timeout")}],["deferred",{error:new Missing()}],["cancel",{error:new Missing(),noLink:true}],
  ["deferred",{status:"unknown",amountPaid:0}],["deferred",{status:"success",amountPaid:2500,fee:-1}]
 ]
 for(const [wanted,change] of checks){
  const item=make();if(change.noLink)item.has_checkout=false
  const calls=[]
  const api=compile("lib/revenue/payments.ts",{"server-only":{},"@/lib/supabase/service":{createServiceClient:()=>({
   rpc:function(name,args){calls.push([name,args]);if(name==="plus_claim_checkout_expiry")return {data:[item]};return {data:true}}
  })},"@/lib/korapay":{KorapayChargeMissing:Missing,initializeKorapayCharge:()=>assert.fail("Never initialise"),
   queryKorapayCharge:async()=>{if(change.error)throw change.error;return {reference:item.ref,currency:"NGN",amount:2500,fee:20,...change}}}})
  const result=await api.expireAbandonedCheckouts()
  assert.equal(result.checked,1)
  assert.equal(result.cancelled,wanted==="cancel"?1:0);assert.equal(result.paid,wanted==="paid"?1:0);assert.equal(result.deferred,wanted==="deferred"?1:0)
  if(wanted==="cancel")assert.deepEqual(calls[1],["plus_cancel_unpaid_checkout",{p_ref:item.ref,p_lease:item.lease,p_amount:2500,p_missing:!!change.noLink}])
  if(wanted==="paid")assert.deepEqual(calls[1],["plus_settle",{p_ref:item.ref,p_amount:250000,p_tx:item.ref,p_fee:2000}])
  if(wanted==="deferred")assert.equal(calls.length,1)
 }
})
test("late signed verification remains owner-scoped and reactivates cancelled orders",async()=>{
 const r=ref();let lookups=0,settlements=0,order={amount:2500,status:"cancelled"}
 class Missing extends Error{}
 const api=compile("lib/revenue/payments.ts",{"server-only":{},"@/lib/supabase/service":{createServiceClient:()=>({
  from:()=>({select(){return this},eq(k,v){this[k]=v;return this},maybeSingle(){return{data:this.owner_id==="other"?null:order}}}),
  rpc(name){assert.equal(name,"plus_settle");settlements++;order={...order,status:"paid"};return {data:true}}
 })},"@/lib/korapay":{KorapayChargeMissing:Missing,queryKorapayCharge:async()=>{lookups++;return {reference:r,currency:"NGN",status:"success",amount:2500,amountPaid:2500,fee:20}}}})
 assert.equal(await api.verify(r,"other"),false);assert.equal(await api.verify(r,undefined,2501),false);assert.equal(lookups,0)
 assert.equal(await api.verify(r,"owner"),true);assert.equal(await api.verify(r),true);assert.equal(lookups,1);assert.equal(settlements,1)
})
test("signed expiry route rejects cross-scope, stale, forged, replay and missing proofs",async()=>{
 let calls=0;const accepted=new Set();const key="ab".repeat(32);const path="/api/cron/unibix-plus-expire"
 const modules={"node:crypto":require("node:crypto"),"@/lib/supabase/service":{createServiceClient:()=>({rpc(name,{p_nonce}){
  assert.equal(name,"plus_consume_expiry_run");if(accepted.has(p_nonce))return {data:false};accepted.add(p_nonce);return {data:true}
 }})},"@/lib/revenue/payments":{expireAbandonedCheckouts:async()=>{calls++;return {checked:0,cancelled:0,paid:0,deferred:0}}}}
 const stamp=()=>Math.floor(Date.now()/1000)
 const proof=(prefix="unibix-plus-expiry-v1:GET:"+path+":",s=stamp(),n=crypto.randomUUID(),k=key)=>s+"."+n+"."+require("node:crypto").createHmac("sha256",k).update(prefix+s+":"+n).digest("hex")
 const request=(signed,url=path)=>new Request("https://example.test"+url,{headers:signed?{"x-unibix-plus-expiry-run":signed}:{}})
 const live=compile("app/api/cron/unibix-plus-expire/route.ts",modules,{UNIBIX_CENTRE_ENABLED:"1",UNIBIX_AI_REPLY_CRON_SECRET:key}).GET
 for(const req of [request(null),request("wrong"),request(proof(undefined,stamp()-91)),request(proof(undefined,stamp()+11)),request(proof("unibix-ai-reply-v1:")),request(proof(undefined,stamp(),crypto.randomUUID(),"cd".repeat(32))),request(proof(),path+"?other=1"),request(proof(),"/wrong"),new Request("https://example.test"+path,{headers:{authorization:"Bearer "+key}})])assert.equal((await live(req)).status,403)
 assert.equal(calls,0)
 const signed=proof();assert.equal((await live(request(signed))).status,200);assert.equal((await live(request(signed))).status,403);assert.equal(calls,1)
 const preview=compile("app/api/cron/unibix-plus-expire/route.ts",modules,{UNIBIX_CENTRE_ENABLED:"1",UNIBIX_FREE_PREVIEW:"1",UNIBIX_AI_REPLY_CRON_SECRET:key}).GET
 assert.deepEqual(await (await preview(request(proof()))).json(),{enabled:false});assert.equal(calls,1)
})
test("nonce replay RPC denies public roles and consumes once",async()=>{
 const db=new PGlite()
 try{
  await db.exec("create role anon;create role authenticated;create role service_role bypassrls;")
  await db.exec(replayMigration)
  const n=crypto.randomUUID()
  for(const role of ["anon","authenticated"]){
   await db.exec("set role "+role)
   await assert.rejects(db.query("select public.plus_consume_expiry_run($1)",[n]),/permission denied/)
   await db.exec("reset role")
  }
  await db.exec("set role service_role")
  const consume=async()=> (await db.query("select public.plus_consume_expiry_run($1) as ok",[n])).rows[0].ok
  assert.equal(await consume(),true);assert.equal(await consume(),false)
  await assert.rejects(db.query("select * from public.plus_expiry_runs"),/permission denied/)
  await db.exec("reset role")
 }finally{await db.close()}
})
test("explicit charge-not-found is different from transport/auth/malformed failures",async()=>{
 const base={"node:crypto":require("node:crypto")}
 const env={KORAPAY_SECRET_KEY:"synthetic-fixture"}
 for(const [status,payload,missing] of [
  [404,{status:false,message:"Charge not found"},true],
  [400,{status:false,message:"Charge not found"},true],
  [404,{status:false,message:"Not Found"},false],
  [500,{status:false,message:"Charge not found"},false],
  [401,{status:false,message:"Charge not found"},false],
  [200,{status:false,message:"Charge not found"},false]
 ]){
  const api=compile("lib/korapay.ts",base,env,async()=>Response.json(payload,{status}))
  await assert.rejects(api.queryKorapayCharge(ref()),e=> (e instanceof api.KorapayChargeMissing)===missing)
 }
})
