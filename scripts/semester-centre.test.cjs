const {PGlite}=require('@electric-sql/pglite')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const id=()=>crypto.randomUUID()
async function run(){
 const db=new PGlite()
 const [user,other,school,profile,exam,group]=Array.from({length:6},id)
 const query=async(sql,...params)=>(await db.query(sql,params)).rows
 const one=async(sql,...params)=>(await query('select '+sql+' as result',...params))[0].result
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid,email_confirmed_at timestamptz,deleted_at timestamptz,is_anonymous boolean default false);
 create table auth.sessions(id uuid,user_id uuid,created_at timestamptz);
 create table unibix_owned_booking_requests(owner_uid uuid,listing_id uuid,accepted_rent int,state text);create table accommodations(id uuid primary key);create table user_profiles(id uuid primary key,auth_user_id uuid);
 create table exam_attempts(id uuid primary key default gen_random_uuid(),profile_id uuid,exam_id uuid,status text);
 insert into auth.users values('${user}',now()-interval '1 year'),('${other}',now()-interval '1 day');
 insert into user_profiles values('${profile}','${user}');insert into accommodations values('${school}');`)
 await db.exec(readFileSync('supabase/migrations/20261221000200_semester_centre.sql','utf8'))
 await db.exec(readFileSync('scripts/semester-managed-holds.sql','utf8'))
 const access=()=>one('plus_access($1)',user)
 for(const role of ['anon','authenticated']){
  await db.exec('set role '+role)
  await assert.rejects(access(),/permission denied/)
  await assert.rejects(query('select * from plus_ledger'),/permission denied/)
  await db.exec('reset role')
 }
 await db.exec('set role service_role')
 await assert.rejects(query('select * from auth.users'),/permission denied/)
 assert.equal((await access()).level,'Preview')
 await db.exec('reset role')
 await assert.rejects(one('plus_checkout($1)',user),/paused/)
 await db.exec("update plus_policy set activated=now()-interval '20 days',sales=true,departments=true,ai_meter=true,daily_usd=1,monthly_usd=10,single_login=true,rewards=true,rentals=true")
 assert.equal((await access()).level,'Basic')
 assert.equal((await one('plus_access($1)',other)).level,'Trial')
 const start=(e)=>query("insert into exam_attempts(profile_id,exam_id,status) values($1,$2,'in_progress')",profile,e)
 const simultaneous=await Promise.allSettled([start(exam),start(exam)])
 assert.equal(simultaneous.filter(x=>x.status==='fulfilled').length,1)
 await start(id());await assert.rejects(start(id()),/DAILY_LIMIT/)
 assert.equal((await access()).sets,0)
 const reward=()=>one("plus_reward($1,'same','bonus_set')",user)
 assert(await reward());assert.equal(await reward(),false)
 assert.equal((await access()).sets,1)
 const ref=await one('(plus_checkout($1)).ref',user)
 assert.equal(await one('(plus_checkout($1)).ref',user),ref)
 const settle=n=>one("plus_settle($1,$2,'tx',100)",ref,n)
 assert.equal(await settle(100),false);assert(await settle(250000))
 const expiry=(await access()).expires
 assert(await settle(250000));assert.equal((await access()).expires,expiry)
 assert.equal((await access()).price,4000)
 await query("insert into plus_groups(id,department,representative,seats) values($1,'Engineering',$2,1)",group,user)
 const join=u=>one('plus_join($1,$2)',u,group)
 assert.deepEqual(await Promise.all([join(user),join(other)]),[true,false])
 assert(await join(user))
 const reserve=()=>one("plus_reserve($1,$2,'test',0.6)",user,id())
 assert.equal(await reserve(),'reserved');assert.equal(await reserve(),'budget')
 await db.exec("update plus_usage set state='failed' where kind='ai'")
 assert.equal((await access()).ai,10)
 const old=id(),fresh=id()
 await query("insert into auth.sessions values($1,$2,now()-interval '1 hour'),($3,$2,now())",old,user,fresh)
 const ok=s=>one("plus_session_ok($1,$2,'web')",user,s)
 assert(await ok(fresh));assert.equal(await ok(old),false)
 const visit=async u=>(await query("insert into plus_visits(student,listing,mode) values($1,$2,'video') returning id",u,school))[0].id
 const v=await visit(user),v2=await visit(other)
 const step=(v,u,next,staff=false)=>one("plus_visit_step($1,$2,$3,$4,'verified visit',2,300000)",v,u,staff,next)
 await assert.rejects(step(v,other,'checking'),/private/)
 await assert.rejects(step(v,user,'held',true),/invalid/)
 for(const [x,u] of [[v,user],[v2,other]]){
  for(const status of ['checking','available','inspection','inspected','approved'])await step(x,u,status,['available','inspected'].includes(status))
 }
 await step(v,user,'held',true);await assert.rejects(step(v2,other,'held',true),/unique/)
 await one("plus_manage($1,'policy',$2)",user,JSON.stringify({standard:5000}))
 assert.equal((await access()).price,5000)
 assert.equal((await one("plus_summary()")).gross,2500)
 const submit=n=>query("insert into unibix_owned_booking_requests(owner_uid,listing_id,accepted_rent,state) values($1,$2,$3,'pending')",user,school,n)
 await assert.rejects(submit(1),/hold required/)
 await submit(300000)
 await query("update plus_visits set hold_until=now()-interval '1 hour' where id=$1",v)
 await assert.rejects(query("update unibix_owned_booking_requests set state='issued'"),/hold required/)
 const reverse=n=>one("plus_reverse($1,'tx',$2)",ref,n)
 assert.equal(await reverse(1),false);assert(await reverse(250000));assert(await reverse(250000))
 assert.equal((await access()).level,'Plus') // sponsored term remains
 await db.close()
 console.log('Access, payments, seats, reward deduplication, AI, sessions and rental holds passed')
}
run().catch(e=>{console.error(e.message,e.detail,e.where);process.exitCode=1})
