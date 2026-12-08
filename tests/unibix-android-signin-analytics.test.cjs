const migration=require("node:fs").readFileSync(require("node:path").join(__dirname,"../supabase/migrations/20261208210000_unibix_android_signin_analytics.sql"),"utf8");
// Node + PGlite. Isolated DB, synthetic identities, no hosted access.
const {PGlite}=require(process.env.PGLITE_MODULE || "@electric-sql/pglite");
const assert=require("node:assert/strict");
const db=new PGlite();
const uid="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",other="bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb";
const first="11111111-1111-4111-a111-111111111111",repeat="22222222-2222-4222-a222-222222222222", stale="33333333-3333-4333-a333-333333333333", separate="44444444-4444-4444-a444-444444444444";
const setup="create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid,email_confirmed_at timestamptz,is_anonymous boolean,banned_until timestamptz);create table auth.sessions(id uuid,user_id uuid,created_at timestamptz);";
const q=async(sql,a)=>db.query(sql,a);
const v=async(sql,a)=>Object.values((await q(sql,a)).rows[0])[0];
const as=async(role,f)=>{await db.exec("set role "+role);try{return await f()}finally{await db.exec("reset role")}};
let n=0;
const eq=(a,b)=>{assert.equal(a,b);n++};
(async()=>{
 await db.exec(setup);await db.exec(migration);
 await q("insert into auth.users values($1,now(),false,null),($2,now(),false,null)",[uid,other]);
 await q("insert into auth.sessions values($1,$5,now()),($2,$5,now()),($3,$5,now()-interval '30 minutes'),($4,$6,now())",[first,repeat,stale,separate,uid,other]);
 for(const role of ["anon","authenticated"]){
   await assert.rejects(as(role,()=>q("select public.unibix_android_signin_count()")),/permission denied/);n++;
   await assert.rejects(as(role,()=>q("select public.unibix_record_android_signin($1,$2)",[uid,first])),/permission denied/);n++;
 }
 await as("service_role",async()=>{
   const mark=(account,session)=>v("select public.unibix_record_android_signin($1,$2)",[account,session]);
   const count=async()=>Number(await v("select public.unibix_android_signin_count()"));
   eq(await count(),0);
   eq(await mark(uid,stale),false);
   eq(await mark(uid,separate),false);
   eq(await mark(uid,first),true);
   eq(await mark(uid,first),true);
   eq(await mark(uid,repeat),true);
   eq(await count(),1);
   eq(await mark(other,separate),true);
   eq(await count(),2);
   await assert.rejects(()=>q("select * from public.unibix_android_signin_accounts"),/permission denied/);n++;
 });
 eq(await v("select count(*)::int from public.unibix_android_signin_accounts where octet_length(account_key)=32"),2);
 await q("update public.unibix_android_signin_accounts set last_day=(now() at time zone 'Africa/Lagos')::date-30 where account_key=sha256(convert_to($1,'UTF8'))",[uid]);
 eq(Number(await v("select public.unibix_android_signin_count()")),1);
 await q("select public.unibix_android_signin_prune()");
 eq(await v("select count(*)::int from public.unibix_android_signin_accounts"),1);
 await q("update auth.users set banned_until=now()+interval '1 day' where id=$1",[uid]);
 eq(await as("service_role",()=>v("select public.unibix_record_android_signin($1,$2)",[uid,first])),false);
 console.log(n+" Android sign-in database assertions passed");
 await db.close();
})().catch(e=>{console.error(e);process.exit(1)});
