// Synthetic PostgreSQL regression test. No real student data, provider calls or production writes.
// Run with node tests/unibix-ai-reply-meter-postgres.test.cjs (PGlite installed or PGLITE_MODULE set).
const {readFileSync}=require("node:fs");
const {join}=require("node:path");
const assert=require("node:assert/strict");
const {PGlite}=require(process.env.PGLITE_MODULE || "@electric-sql/pglite");
const db=new PGlite();
const file=(name)=>readFileSync(join(__dirname,"../supabase/migrations",name),"utf8");
const base=file("20261208190000_unibix_ai_reply_jobs.sql");
const centre=file("20261221000200_semester_centre.sql");
const patch=file("20261222132635_unibix_ai_queue_meter.sql");
const take=(prefix,end)=>{const from=centre.indexOf(prefix),to=centre.indexOf(end,from);assert(from>=0&&to>=0);return centre.slice(from,to+end.length)};
const setup=`
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create schema vault;
create schema extensions;
create schema net;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,is_anonymous boolean,banned_until timestamptz,deleted_at timestamptz);
create table public.user_profiles(email text,auth_user_id uuid);
create table public.unibix_fcm_devices(id uuid primary key default gen_random_uuid(),owner_uid uuid references auth.users(id),installation text,fcm_token text);
create function public.unibix_ai_take(p_owner uuid) returns boolean language sql as $$ select true $$;
create table vault.decrypted_secrets(name text,decrypted_secret text);
create function extensions.hmac(p_message text,p_secret text,p_alg text) returns bytea language sql as $$ select decode(repeat('01',32),'hex') $$;
create function net.http_get(url text,headers jsonb,timeout_milliseconds integer) returns bigint language sql as $$ select 1::bigint $$;
grant usage on schema auth to service_role;
grant select on auth.users,public.user_profiles,public.unibix_fcm_devices to service_role;
`;
let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++};
const uid="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",other="bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb",ins="a".repeat(16);
const id=n=>"11111111-1111-4111-a111-"+String(n).padStart(12,"0");
const msg=JSON.stringify([{role:"user",content:"synthetic question"}]);
const q=(s,p)=>db.query(s,p);
const v=async(s,p)=>Object.values((await q(s,p)).rows[0]??{})[0];
const as=async(role,fn)=>{await db.exec("set role "+role);try{return await fn()}finally{await db.exec("reset role")}};
const start=(req,owner=uid)=>v("select public.unibix_ai_reply_metered_enqueue($1,$2,$3,$4)",[owner,ins,req,msg]);
const claim=async(owner=uid)=>(await q("select * from public.unibix_ai_reply_claim($1)",[owner])).rows[0];
const available=(owner=uid)=>v("select (public.plus_access($1)->>'ai')::int",[owner]);
const reserve=(row,max=.0226)=>v("select public.unibix_ai_reply_reserve($1,$2,$3,$4,$5,$6)",[row.owner_uid,row.installation,row.request_id,row.lease,"openai/gpt-oss-20b",max]);
const settle=(row,answer=null,reason="unavailable",retry=false)=>v("select public.unibix_ai_reply_metered_finish($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",[row.owner_uid,row.installation,row.request_id,row.lease,answer,reason,retry,answer?100:null,answer?50:null,answer?0.000035:null]);
const direct=(owner,req,max=.0226)=>v("select public.plus_reserve($1,$2,$3,$4)",[owner,req,"openai/gpt-oss-20b",max]);
const credit=(ticket)=>v("select state from public.plus_usage where ticket=$1",[ticket]);
const state=(req)=>v("select state from public.unibix_ai_reply_jobs where request_id=$1",[req]);
const retryNow=(req)=>q("update public.unibix_ai_reply_jobs set available_at=now()-interval '1 second' where request_id=$1",[req]);
(async()=>{
 await db.exec(setup);
 await db.exec(base);
 // Use the actual committed policy, ledger, usage and reserve/access functions rather than mock limits.
 for(const name of ["plus_policy","plus_ledger","plus_usage"]){await db.exec(take("create table public."+name+"(","\n);"))}
 await db.exec("insert into public.plus_policy(id) values(1);"+take("create function public.plus_access(","end $$;")+take("create function public.plus_reserve(","end $$;")+
 "grant select,insert,update,delete on public.plus_policy,public.plus_ledger,public.plus_usage to service_role;");
 await db.exec(patch);
 await q("insert into auth.users(id,email,email_confirmed_at,is_anonymous) values($1,'one@test.invalid',now()-interval '100 days',false),($2,'two@test.invalid',now()-interval '100 days',false)",[uid,other]);
 await q("insert into public.user_profiles values('one@test.invalid',$1),('two@test.invalid',$2)",[uid,other]);
 await q("insert into public.unibix_fcm_devices(owner_uid,installation,fcm_token) values($1,$3,'one'),($2,$3,'two')",[uid,other,ins]);
 await db.exec("update public.plus_policy set activated=now()-interval '50 days',sales=false,ai_meter=true,daily_usd=100,monthly_usd=100;");
 for(const role of ["anon","authenticated"]){
   for(const statement of [
    "select public.unibix_ai_reply_metered_enqueue(null,null,null,null)",
    "select public.unibix_ai_reply_reserve(null,null,null,null,null,null)",
    "select public.unibix_ai_reply_metered_finish(null,null,null,null,null,null,null,null,null,null)",
    "select public.unibix_ai_reply_metered_ack(null,null,null)"]){
    await assert.rejects(as(role,()=>q(statement)),/permission denied/);checks++;
   }
 }
 await as("service_role",async()=>{
  eq(await available(),10);
  // A direct reply uses the same credit and reservations as the queued path.
  for(let n=1;n<=9;n++){
   eq(await direct(uid,id(n)),"reserved");
   await q("update public.plus_usage set state='done' where ticket=$1",[id(n)]);
  }
  eq(await available(),1);
  eq(await start(id(10)),"pending");
  eq(await start(id(11)),"pending"); // Enqueued before tenth credit is reserved.
  const a=await claim();eq(await reserve(a),"reserved");eq(await reserve(a),"duplicate");eq(await available(),0);
  eq(await direct(uid,id(12)),"limit");
  eq(await settle(a,"one answer"),true);eq(await settle(a,"duplicate answer"),false);eq(await credit(a.lease),"done");eq(await state(a.request_id),"ready");
  eq(await start(a.request_id),"existing");eq(await start(id(13)),"credits");
  const b=await claim();eq(await reserve(b),"limit");eq(await settle(b,null,"credits"),true);eq(await state(b.request_id),"failed");
  eq(await v("select failure_reason from public.unibix_ai_reply_jobs where request_id=$1",[b.request_id]),"credits");
  eq(await v("select count(*)::int from public.plus_usage where state='done' and subject=$1",[uid]),10);
 });
 await db.exec("update public.plus_policy set sales=true;");
 await as("service_role",async()=>{
  eq(await available(other),3);
  eq(await start(id(20),other),"pending");
  const first=await claim(other);eq(await reserve(first),"reserved");eq(await available(other),2);
  // Provider failure refunds a credit and retains the conservative budget cost.
  eq(await settle(first,null,"unavailable",true),true);eq(await credit(first.lease),"failed");eq(await available(other),3);eq(await state(id(20)),"pending");
  await retryNow(id(20));const second=await claim(other);eq(await reserve(second),"reserved");
  // A dropped Worker after reservation leaves a pending ticket. New lease refunds it.
  await retryNow(id(20));const third=await claim(other);eq(await reserve(third),"reserved");eq(await credit(second.lease),"failed");eq(await available(other),2);
  eq(await settle(second,"late"),false);
  eq(await settle(third,"valid final"),true);eq(await available(other),2);
  eq(await v("select count(*)::int from public.plus_usage where state='done' and subject=$1",[other]),1);
  // New lease can fail validation before reservation; refund predecessor's pending credit.
  eq(await start(id(25),other),"pending");const orphan=await claim(other);eq(await reserve(orphan),"reserved");
  await retryNow(id(25));const validationFail=await claim(other);
  eq(await settle(validationFail,null,"unavailable"),true);eq(await credit(orphan.lease),"failed");eq(await available(other),2);
  eq(await start(id(21),other),"pending");const cancelling=await claim(other);eq(await reserve(cancelling),"reserved");eq(await available(other),1);
  eq(await v("select public.unibix_ai_reply_metered_ack($1,$2,$3)",[other,ins,id(21)]),true);eq(await credit(cancelling.lease),"failed");eq(await available(other),2);eq(await settle(cancelling,"late after cancellation"),false);
  eq(await direct(other,id(22)),"reserved");eq(await direct(other,id(23)),"reserved");eq(await available(other),0);eq(await start(id(24),other),"credits");
  // Refund only pending on cancellation: done charged credit stays done.
  eq(await v("select public.unibix_ai_reply_metered_ack($1,$2,$3)",[other,ins,id(20)]),true);eq(await credit(third.lease),"done");
 });
 // Use a new verified account to demonstrate shared global budget, despite remaining credits.
 const thirdUser="cccccccc-cccc-4ccc-accc-cccccccccccc";
 await q("insert into auth.users(id,email,email_confirmed_at,is_anonymous) values($1,'three@test.invalid',now()-interval '100 days',false)",[thirdUser]);
 await q("insert into public.unibix_fcm_devices(owner_uid,installation,fcm_token) values($1,$2,'three')",[thirdUser,ins]);
 await db.exec("update public.plus_policy set daily_usd=(select sum(cost_usd) from public.plus_usage)+0.001;");
 await as("service_role",async()=>{
  eq(await available(thirdUser),3);eq(await start(id(30),thirdUser),"pending");const budget=await claim(thirdUser);eq(await reserve(budget),"budget");eq(await settle(budget,null,"budget"),true);
  eq(await available(thirdUser),3);eq(await v("select failure_reason from public.unibix_ai_reply_jobs where request_id=$1",[id(30)]),"budget");
 });
 // A lease deadline passes before another worker claims it. The stale worker cannot publish;
 // the queued job remains recoverable and a new lease can complete it exactly once.
 await db.exec("update public.plus_policy set daily_usd=100;");
 await as("service_role",async()=>{
  eq(await start(id(32),thirdUser),"pending");const stale=await claim(thirdUser);eq(await reserve(stale),"reserved");
  await retryNow(id(32));eq(await settle(stale,"late without replacement"),false);
  eq(await credit(stale.lease),"failed");eq(await state(id(32)),"pending");eq(await available(thirdUser),3);
  const next=await claim(thirdUser);eq(await reserve(next),"reserved");eq(await settle(next,"fresh answer"),true);
  eq(await credit(next.lease),"done");eq(await available(thirdUser),2);
  await q("update public.plus_usage set day=day-1 where ticket=$1",[next.lease]);
 });
 // Cleanup of an expired queue item also releases its metered pending credit.
 await db.exec("update public.plus_policy set daily_usd=100;");
 await as("service_role",async()=>{
  eq(await start(id(31),thirdUser),"pending");const expired=await claim(thirdUser);eq(await reserve(expired),"reserved");eq(await available(thirdUser),2);
  await q("update public.unibix_ai_reply_jobs set expires_at=now()-interval '1 second' where request_id=$1",[id(31)]);
  await v("select public.unibix_ai_reply_cleanup()");eq(await credit(expired.lease),"failed");eq(await available(thirdUser),3);
 });
 await db.close();console.log(checks+" queue meter assertions passed");
})().catch(e=>{console.error(e.message,e.position,e.detail,e.query);process.exit(1)});

