// Run with node tests/unibix-ai-reply-postgres.test.cjs (PGlite installed or PGLITE_MODULE set).
// Uses a fresh in-memory database. Supabase identity, quota, Vault, and pg_net are synthetic; no network.
const setup="\ncreate role anon; create role authenticated; create role service_role bypassrls;\ncreate schema auth; create schema vault; create schema extensions; create schema net;\ncreate table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz, is_anonymous boolean, banned_until timestamptz);\ncreate table public.user_profiles(email text,auth_user_id uuid);\ncreate table public.unibix_fcm_devices(id uuid primary key default gen_random_uuid(),owner_uid uuid references auth.users(id),installation text,fcm_token text);\ncreate table public.test_quota(owner_uid uuid,n integer default 1);\ncreate function public.unibix_ai_take(p_owner uuid) returns boolean language sql as $$\n insert into public.test_quota(owner_uid) values(p_owner) returning true;\n$$;\ncreate table vault.decrypted_secrets(name text,decrypted_secret text);\ncreate function extensions.hmac(p_message text,p_secret text,p_alg text) returns bytea language sql as $$ select decode(repeat('01',32),'hex') $$;\ncreate table net.test_request(url text,headers jsonb,timeout integer);\ncreate function net.http_get(url text,headers jsonb,timeout_milliseconds integer) returns bigint language sql as $$\n insert into net.test_request values(url,headers,timeout_milliseconds) returning 123::bigint;\n$$;\ngrant usage on schema auth to service_role;\ngrant select on auth.users,public.user_profiles,public.unibix_fcm_devices to service_role;\ngrant insert,select on public.test_quota to service_role;\n";
const migration=require("node:fs").readFileSync(require("node:path").join(__dirname,"../supabase/migrations/20261208190000_unibix_ai_reply_jobs.sql"),"utf8");

const {PGlite}=require(process.env.PGLITE_MODULE || "@electric-sql/pglite");
const assert=require("node:assert/strict");
const db=new PGlite();
let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++};
const uid="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",other="bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb", ins="a".repeat(16), ins2="b".repeat(16);
const req=n=>"11111111-1111-4111-a111-"+String(n).padStart(12,"0");
const msg=JSON.stringify([{role:"user",content:"synthetic exam question"}]);
const q=async(sql,args)=>db.query(sql,args);
const v=async(sql,args)=>Object.values((await q(sql,args)).rows[0]??{})[0];
const as=async(role,fn)=>{await db.exec("set role "+role);try{return await fn()}finally{await db.exec("reset role")}};
const start=(id,device=ins,owner=uid)=>v("select public.unibix_ai_reply_enqueue($1,$2,$3,$4)",[owner,device,id,msg]);
const present=(id,state,rev)=>q("update public.unibix_ai_reply_jobs set foreground=$1,revision=$2 where owner_uid=$3 and installation=$4 and request_id=$5 and revision<$2 and not acknowledged and expires_at>now()",[state,rev,uid,ins,id]);
const claim=async(owner=null)=> (await q("select * from public.unibix_ai_reply_claim($1)",[owner])).rows[0];
const finish=(r,ans,lease=r.lease)=>v("select public.unibix_ai_reply_finish($1,$2,$3,$4,$5)",[r.owner_uid,r.installation,r.request_id,lease,ans]);
const push=async(owner=null)=> (await q("select * from public.unibix_ai_reply_claim_push($1)",[owner])).rows;
(async()=>{
 await db.exec(setup);
 await db.exec(migration);
 await q("insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'one@sample.test',now(),false),($2,'two@sample.test',now(),false)",[uid,other]);
 await q("insert into public.user_profiles values ('one@sample.test',$1),('two@sample.test',$2)",[uid,other]);
 await q("insert into public.unibix_fcm_devices(owner_uid,installation,fcm_token) values($1,$2,'origin-token'),($1,$3,'other-install'),($4,$2,'other-account')",[uid,ins,ins2,other]);
 for(const role of ["anon","authenticated"]){
  for(const query of ["select * from public.unibix_ai_reply_jobs","select * from public.unibix_ai_reply_claim_push(null)","select * from public.unibix_ai_reply_scheduler_runs"]){
   await assert.rejects(as(role,()=>q(query)),/permission denied/);checks++;
  }
 }
 await as("service_role",async()=>{
  eq(await start(req(1),ins2,other),"not_registered");
  eq(await start(req(1)),"pending");eq(await start(req(1)),"existing");
  eq(await v("select count(*)::int from public.test_quota where owner_uid=$1",[uid]),1);
  const row=await claim();eq(row.request_id,req(1));eq(row.attempts,1);eq(await claim(),undefined);
  eq(await finish(row,"synthetic answer","99999999-9999-4999-a999-999999999999"),false);
  await present(req(1),false,2);await present(req(1),true,1);eq(await finish(row,"synthetic answer"),true);
  eq((await q("select state,messages,answer,revision from public.unibix_ai_reply_jobs")).rows[0],{state:"ready",messages:null,answer:"synthetic answer",revision:2});
  eq(await push(),[{request_id:req(1),fcm_token:"origin-token"}]);eq(await push(),[]);
  await start(req(2));const row2=await claim();await present(req(2),false,1);
  await finish(row2,"synthetic b");await present(req(2),true,2);await present(req(2),false,3);eq(await push(),[]);
  await start(req(3));const row3=await claim();await present(req(3),false,1);await finish(row3,"synthetic c");
 });
 await q("update auth.users set banned_until=now()+interval '1 day' where id=$1",[uid]);
 await as("service_role",async()=>eq(await push(),[]));
 await q("update auth.users set banned_until=null where id=$1",[uid]);
 await as("service_role",async()=>{
  eq(await push(),[{request_id:req(3),fcm_token:"origin-token"}]);
  await start(req(4));const row4=await claim();await present(req(4),false,1);
  await q("update public.unibix_ai_reply_jobs set acknowledged=true,foreground=true,state='failed',messages=null,answer=null,lease=null where owner_uid=$1 and installation=$2 and request_id=$3",[uid,ins,req(4)]);
  eq(await finish(row4,"must be suppressed"),false);eq(await push(),[]);
  await start(req(5));const row5=await claim();
  await q("update public.unibix_ai_reply_jobs set attempts=3,available_at=now()-interval '1 min' where request_id=$1",[req(5)]);
  await q("select public.unibix_ai_reply_cleanup()");
  eq(await v("select state from public.unibix_ai_reply_jobs where request_id=$1",[req(5)]),"failed");eq(await finish(row5,"old worker"),false);
  await q("update public.unibix_ai_reply_jobs set expires_at=now()-interval '1 min' where request_id=$1",[req(5)]);
  await q("select public.unibix_ai_reply_cleanup()");
  eq(await v("select count(*)::int from public.unibix_ai_reply_jobs where request_id=$1",[req(5)]),0);
  await start(req(6));
 });
 await q("insert into vault.decrypted_secrets values('unibix_ai_reply_cron_production_v1',$1)",["0".repeat(64)]);
 eq(Number(await v("select public.unibix_ai_reply_scheduler_tick()")),123);
 const signed=await v("select headers->>'X-UniBix-AI-Run' from net.test_request");
 eq(signed.length,112);
 const matches=/^(\d{10})\.([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})\.([a-f0-9]{64})$/.exec(signed);
 eq(!!matches,true);
 await as("service_role",async()=>{
  eq(await v("select public.unibix_ai_reply_scheduler_consume($1)",[matches[2]]),true);
  eq(await v("select public.unibix_ai_reply_scheduler_consume($1)",[matches[2]]),false);
 });
 await as("service_role",async()=>{
  const outside=await claim(other);
  eq(outside,undefined); // Pending work belongs to the pilot only.
  await start(req(7),ins,other);
  const scoped=await claim(other);
  eq(scoped.owner_uid,other);
  eq(scoped.request_id,req(7));
  await q("update public.unibix_ai_reply_jobs set foreground=false,revision=1 where owner_uid=$1 and request_id=$2",[other,req(7)]);
  eq(await finish(scoped,"synthetic outside pilot answer"),true);
  eq(await push(uid),[]);
  eq(await push(null),[{request_id:req(7),fcm_token:"other-account"}]);
  eq((await claim(uid)).request_id,req(6));
 });
 await q("delete from public.unibix_fcm_devices where installation=$1 and owner_uid=$2",[ins,uid]);
 eq(await v("select count(*)::int from public.unibix_ai_reply_jobs where owner_uid=$1",[uid]),0);
 await db.close();
 console.log(checks+" migration assertions passed");
})().catch(e=>{console.error(e.message,e.position,e.detail,e.query);process.exit(1)});
