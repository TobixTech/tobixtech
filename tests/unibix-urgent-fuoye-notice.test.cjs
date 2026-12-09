const assert=require('node:assert/strict')
const {test}=require('node:test')
const fs=require('node:fs')
const path=require('node:path')
const root=path.join(__dirname,"..")
const schoolPost="e6834ea1-d8ee-49b5-906f-64f9ae885525"
const otherPost="e6834ea1-d8ee-49b5-906f-64f9ae885526"
const source="https://news.fuoye.edu.ng/exam-timetable-update"
test("source verification and urgent-only Firebase payload",async()=>{
  const {officialFuoyeSource,firstOfficialFuoyeSource,urgentCampusPayload}=await import("../lib/unibix/urgent-campus-payload.mjs")
  assert.equal(officialFuoyeSource(source+"/"),source)
  assert.equal(firstOfficialFuoyeSource("[Source]("+source+"/)"),source)
  assert.equal(firstOfficialFuoyeSource('<a href="'+source+'">Official source</a>'),source)
  for(const rejected of ["https://fuoye.edu.ng.example.com/notice","https://fuoye.edu.ng@evil.test/notice","https://fuoye.edu.ng/","http://fuoye.edu.ng/notice","https://fuoye.edu.ng/notice?redirect=external","https://fuoye.edu.ng:444/notice"])
    assert.equal(officialFuoyeSource(rejected),null,rejected)
  const now=Date.now()
  const item={device:"token_a".repeat(8),id:schoolPost,title:"FUOYE exam timetable changed",expiresAt:new Date(now+5000).toISOString()}
  const result=urgentCampusPayload(item,now)
  assert.deepEqual(result.message.data,{route:"campus-notice",noticeId:schoolPost})
  assert.deepEqual(result.message.android,{ttl:"5s",priority:"HIGH",notification:{channel_id:"unibix-fuoye-urgent-notices"}})
  assert.equal(urgentCampusPayload({...item,id:source},now),null)
  assert.equal(urgentCampusPayload(item,now+6000),null)
})
test("isolated Postgres: only current scoped devices; single queue per post/source; changes and expiration fail closed",async(t)=>{
  const packagePath=process.env.UNIBIX_PGLITE_PATH
  if(!packagePath){t.skip("Set UNIBIX_PGLITE_PATH to pinned PGlite for isolated SQL");return}
  const {PGlite}=require(packagePath),db=new PGlite()
  t.after(()=>db.close())
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key);
    create table public.talk_posts(id uuid primary key, slug text not null, title text not null, body text not null, category text not null, is_published boolean not null);
    grant select on public.talk_posts to service_role;
  `)
  for(const file of ["300_unibix_public_push.sql","330_unibix_urgent_fuoye_notices.sql"])
    await db.exec(fs.readFileSync(path.join(root,"scripts",file),"utf8"))
  const uid=(i)=>"0e0017c7-32ab-491e-a67b-89cc29d4ffc"+i
  for(let i=1;i<=4;i++)await db.query("insert into auth.users values ($1)",[uid(i)])
  const stmt=(name,args)=>db.query("select public."+name+"("+args.map((_,i)=>"$"+(i+1)).join(",")+") as val",args).then(x=>x.rows[0].val)
  const reg=(i,scope)=>stmt(scope===undefined?"unibix_fcm_register":"unibix_fcm_register_notice_scope",
    [uid(i),"abcdef012345678"+i,"token_a".repeat(8)+i,...(scope===undefined?[]:[scope])])
  assert.equal(await reg(1,true),"ok")
  assert.equal(await reg(2,undefined),"ok")
  assert.equal(await reg(3,true),"ok")
  assert.equal(await reg(4,true),"ok")
  await db.query("update public.unibix_fcm_devices set urgent_fuoye_opted_at=now()-interval '31 days' where owner_uid=$1",[uid(4)])
  const title="Verified change",body="[Source]("+source+")",slug="verified-change"
  for(const post of [schoolPost,otherPost])await db.query("insert into public.talk_posts values ($1,$2,$3,$4,'campus',true)",[post,slug,title,body])
  const preview=(post=schoolPost,uri=source)=>stmt("unibix_urgent_fuoye_preview",[uid(1),post,uri,"exam_timetable",title,body,slug,"campus",new Date(Date.now()+3600000).toISOString()])
  const a=await preview(),b=await preview(otherPost)
  assert.equal(a.eligibleCount,2)
  await db.exec("set role anon")
  await assert.rejects(db.query("select * from public.unibix_urgent_fuoye_notices"),{code:"42501"})
  await assert.rejects(stmt("unibix_urgent_fuoye_queue",[uid(1),a.id,2]),{code:"42501"})
  await db.exec("reset role")
  await db.exec("set role service_role")
  assert.equal(await stmt("unibix_urgent_fuoye_queue",[uid(2),a.id,2]),"missing")
  assert.equal(await stmt("unibix_urgent_fuoye_queue",[uid(1),a.id,1]),"stale")
  assert.equal(await stmt("unibix_urgent_fuoye_queue",[uid(1),a.id,2]),"queued")
  assert.equal(await stmt("unibix_urgent_fuoye_queue",[uid(1),a.id,2]),"queued")
  assert.equal(await stmt("unibix_urgent_fuoye_queue",[uid(1),b.id,2]),"duplicate")
  assert.deepEqual(await preview(),{code:"duplicate"})
  const claim=(id)=>db.query("select * from public.unibix_urgent_fuoye_claim($1,$2,12)",[uid(1),id]).then(x=>x.rows)
  assert.deepEqual((await claim(a.id)).map(x=>x.owner_uid).sort(),[uid(1),uid(3)])
  assert.deepEqual(await claim(a.id),[])
  await db.query("update public.unibix_urgent_fuoye_deliveries set claimed_at=now()-interval '3 minutes' where notice_id=$1",[a.id])
  assert.deepEqual(await claim(a.id),[])
  assert.equal((await db.query("select count(*)::int as n from public.unibix_urgent_fuoye_deliveries where status='unknown'")).rows[0].n,2)
  assert.equal(await reg(3,false),"ok")
  const c=await preview(otherPost,"https://fuoye.edu.ng/another-notice")
  assert.equal(c.eligibleCount,1)
  assert.equal(await stmt("unibix_urgent_fuoye_queue",[uid(1),c.id,1]),"queued")
  await db.exec("reset role")
  await db.query("update public.talk_posts set is_published=false where id=$1",[otherPost])
  assert.deepEqual(await claim(c.id),[])
  assert.equal((await db.query("select status from public.unibix_urgent_fuoye_deliveries where notice_id=$1",[c.id])).rows[0].status,"skipped")
})
