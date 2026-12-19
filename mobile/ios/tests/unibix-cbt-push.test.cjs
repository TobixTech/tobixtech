const {test}=require("node:test")
const assert=require("node:assert/strict")
const {readFileSync}=require("node:fs")
const ts=require("typescript")
const {createHmac}=require("node:crypto")
const pgPath=process.env.UNIBIX_PGLITE_PATH||"@electric-sql/pglite"
const m="website/lib/unibix/cbt-inbox-v12.ts"
const cron="website/app/api/cron/unibix-cbt-push/route.ts"
const read=m=>readFileSync(m,"utf8")
function evaluate(path,stubs={},env={}){
  const source=ts.transpileModule(read(path),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ESNext}}).outputText
  const module={exports:{}}
  Function("require","module","exports","process",source)((name)=>name==="server-only"?{}:Object.hasOwn(stubs,name)?stubs[name]:require(name),module,module.exports,{env})
  return module.exports
}
const owner="11111111-1111-4111-8111-111111111111",other="22222222-2222-4222-8222-222222222222"
const uprofile="33333333-3333-4333-8333-333333333333",vprofile="44444444-4444-4444-8444-444444444444"
const exam="55555555-5555-4555-8555-555555555555",frozen="66666666-6666-4666-8666-666666666666"
const note="77777777-7777-4777-8777-777777777777",ordinary="88888888-8888-4888-8888-888888888888"
const attempt="99999999-9999-4999-8999-999999999999",invalid="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
const resultToken="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef0123456789:1234"
const otherToken="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef0123456789:2345"
const school="Federal University Oye-Ekiti (FUOYE)"
let hasPg=true
try{require.resolve(pgPath)}catch{hasPg=false}

test("CBT pushes capture exact newly published sources and only the verified result owner's opt-in", {skip:!hasPg},async()=>{
  const {PGlite}=require(pgPath)
  const db=new PGlite()
  try{
    const call=async(q,a)=>(await db.query(q,a)).rows
    await db.exec(`create schema auth;create table auth.users(id uuid primary key);
      create role anon;create role authenticated;create role service_role bypassrls;
      create table public.user_profiles(id uuid primary key,auth_user_id uuid);
      create table public.practice_exams(id uuid primary key,published boolean,is_frozen boolean,school text);
      create table public.practice_questions(exam_id uuid);
      create table public.talk_posts(id uuid primary key,is_published boolean,category text,tags text[]);
      create table public.exam_attempts(id uuid primary key,profile_id uuid,user_id uuid,exam_id uuid,status text,submitted_at timestamptz);
      grant usage on schema public to anon,authenticated,service_role;
      grant select,insert,update,delete on all tables in schema public to service_role;
      grant insert on public.talk_posts to authenticated;
      insert into auth.users values ('${owner}'),('${other}');
      insert into public.user_profiles values ('${uprofile}','${owner}'),('${vprofile}','${other}');`)
    await db.exec(read("website/scripts/300_unibix_public_push.sql"))
    await db.exec(read("website/scripts/306_unibix_cbt_inbox.sql"))
    await db.exec("set role authenticated")
    await assert.rejects(()=>call("select * from public.unibix_cbt_push_claim(12)"),/permission denied/)
    await assert.rejects(()=>call("select * from public.unibix_cbt_push_deliveries"),/permission denied/)
    await call("insert into public.talk_posts values ($1,true,'cbt',null)",[invalid])
    await db.exec("reset role; set role service_role")
    assert.equal((await call("select public.unibix_fcm_register($1,$2,$3) v",[owner,"a".repeat(16),resultToken]))[0].v,"ok")
    await call("select public.unibix_fcm_register($1,$2,$3)",[other,"b".repeat(16),otherToken])
    await call("insert into public.practice_exams values ($1,false,false,$3),($2,true,true,$3)",[exam,frozen,school])
    await call("insert into public.practice_questions values($1),($2)",[exam,frozen])
    await call("insert into public.talk_posts values($1,false,'general',array[' CBT ']),($2,true,'general',array['cbt-ish'])",[note,ordinary])
    assert.equal((await call("select * from public.unibix_cbt_push_events")).length,0)
    await call("update public.practice_exams set published=true where id=$1",[exam])
    await call("update public.practice_exams set published=false where id=$1",[exam])
    await call("update public.practice_exams set published=true where id=$1",[exam])
    await call("update public.talk_posts set is_published=true where id=$1",[note])
    await call("update public.talk_posts set category='cbt' where id=$1",[note])
    await call("insert into public.exam_attempts values($1,$2,null,$3,'in_progress',null),($4,$2,$5,$3,'submitted',now())",[attempt,uprofile,exam,invalid,other])
    await call("update public.exam_attempts set status='failed',submitted_at=now() where id=$1",[attempt])
    await call("update public.exam_attempts set submitted_at=now() where id=$1",[attempt])
    assert.deepEqual(await call("select kind,owner_uid from public.unibix_cbt_push_events order by kind"),[
      {kind:"post",owner_uid:null},{kind:"result",owner_uid:owner},{kind:"set",owner_uid:null},
    ])
    const jobs=await call("select * from public.unibix_cbt_push_claim(12)")
    assert.equal(jobs.length,5)
    assert.equal((await call("select * from public.unibix_cbt_push_claim(12)")).length,0)
    const eventRows=await call("select id,kind from public.unibix_cbt_push_events")
    const target=async j=>call("select * from public.unibix_cbt_push_target($1,$2,$3)",[j.event_id,j.device_id,j.claim_id])
    const r=jobs.find(j=>j.event_id===eventRows.find(e=>e.kind==="result").id)
    assert.deepEqual(await target(r),[{token:resultToken,kind:"result"}])
    // Withdrawal/freeze after expansion suppresses even work already claimed.
    await call("update public.practice_exams set is_frozen=true where id=$1",[exam])
    await call("update public.talk_posts set is_published=false where id=$1",[note])
    for (const j of jobs.filter(j=>j!==r)) assert.deepEqual(await target(j),[])
    assert.equal((await call("select public.unibix_cbt_push_finish($1,$2,$3,'accepted',null) ok",[r.event_id,r.device_id,r.claim_id]))[0].ok,true)
    assert.deepEqual(await target(r),[])
    // Claimed stale rows are not recycled into new duplicate sends.
    await call("update public.unibix_cbt_push_deliveries set claimed_at=now()-interval '3 minutes' where status='sending'")
    assert.equal((await call("select * from public.unibix_cbt_push_claim(12)")).length,0)
    assert.equal((await call("select count(*)::int n from public.unibix_cbt_push_deliveries where status='unknown'"))[0].n,4)
    // Second result to the other profile is suppressed if the device opts out after claim.
    const a2="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
    await call("insert into public.exam_attempts values($1,$2,null,$3,'submitted',now())",[a2,vprofile,exam])
    const j=(await call("select * from public.unibix_cbt_push_claim(12)"))[0]
    assert.deepEqual(await target(j),[{token:otherToken,kind:"result"}])
    await call("delete from public.unibix_fcm_devices where owner_uid=$1",[other])
    assert.deepEqual(await target(j),[])
  } finally { await db.close() }
})

test("dispatcher authenticates first, uses only guarded target rows, and sends private generic CBT payloads",async()=>{
  const {dispatchCbtPushBatch}=evaluate(m)
  const history=[]
  const send=Object.assign(async (token,notice)=>{history.push([token,notice]);return {status:"accepted"}},{canAuthenticate:async()=>false})
  const jobs=[{event_id:exam,device_id:owner,claim_id:note},{event_id:attempt,device_id:other,claim_id:ordinary}]
  const db={rpc:async(n,args)=>{
    history.push([n,args])
    if(n==="unibix_cbt_push_claim")return {data:jobs}
    if(n==="unibix_cbt_push_target")return {data:args.p_event===exam?[{token:resultToken,kind:"result",score:7}]:[]}
    return {data:true}
  }}
  assert.equal((await dispatchCbtPushBatch(db,send)).ready,false)
  assert.deepEqual(history,[])
  send.canAuthenticate=async()=>true
  assert.deepEqual(await dispatchCbtPushBatch(db,send),{ready:true,claimed:2,recorded:2})
  const notices=history.filter(x=>x[0]===resultToken)
  assert.equal(notices.length,1)
  assert.deepEqual(Object.keys(notices[0][1]).sort(),["body","route","title"])
  assert.equal(notices[0][1].route,"cbt")
  assert.equal(history.find(x=>x[0]==="unibix_cbt_push_finish"&&x[1].p_event===attempt)[1].p_status,"skipped")
})

test("cron is secret-gated and all opt-in rollout flags are required before dispatch",async()=>{
  let ran=0
  const consumed = new Set()
  const stubs={
    "@/lib/unibix/push-cutover":evaluate("website/lib/unibix/push-cutover.ts"),
    "@/lib/supabase/service":{createServiceClient:()=>({rpc:async(name,args)=>{
      assert.equal(name,"unibix_cbt_scheduler_consume")
      assert.equal(args.p_action,"dispatch")
      const fresh=!consumed.has(args.p_nonce)
      consumed.add(args.p_nonce)
      return {data:fresh}
    }})},
    "@/lib/unibix/cbt-inbox-v12":{dispatchCbtPushBatch:async()=>{ran++;return {ready:true,claimed:0,recorded:0}}},
    "@/lib/unibix/fcm":{hasFcmConfig:()=>true,makeFcmSender:()=>({})},
  }
  const env={UNIBIX_CBT_CRON_SECRET:"a".repeat(64),UNIBIX_PUSH_ENABLED:"1",UNIBIX_PUSH_SEND_ENABLED:"1"}
  const request=(nonce)=>{
    const stamp=Math.floor(Date.now()/1000)
    const proof=nonce?createHmac("sha256",env.UNIBIX_CBT_CRON_SECRET).update("unibix-cbt-v1:"+stamp+":"+nonce+":dispatch").digest("hex"):null
    return new Request("https://tobixfuoye.com.ng/api/cron/unibix-cbt-push",{headers:proof?{"x-unibix-cbt-run":stamp+"."+nonce+".dispatch."+proof}:{}})
  }
  assert.equal((await evaluate(cron,stubs,env).GET(request())).status,401)
  const disabled=await evaluate(cron,stubs,env).GET(request(owner))
  assert.deepEqual(await disabled.json(),{enabled:false})
  assert.equal(ran,0)
  const enabled=await evaluate(cron,stubs,{...env,UNIBIX_CBT_PUSH_ENABLED:"1"}).GET(request(other))
  assert.equal(enabled.status,200)
  assert.equal(ran,1)
})
