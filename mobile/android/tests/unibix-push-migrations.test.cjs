const {test}=require("node:test")
const assert=require("node:assert/strict")
const {readFileSync}=require("node:fs")
const pgPath=process.env.UNIBIX_PGLITE_PATH||"@electric-sql/pglite"

let pgAvailable=true
try{require.resolve(pgPath)}catch{pgAvailable=false}
test("Postgres scopes installs, freezes preview audience, and claims a delivery only once",{skip:!pgAvailable},async()=>{
  const {PGlite}=require(pgPath)
  const p=new PGlite()
  try{
    await p.exec(`create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role bypassrls;
      grant usage on schema public to anon,authenticated,service_role;
      insert into auth.users values ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');`)
    for(const f of ["300_unibix_public_push.sql","301_unibix_fcm_queue.sql"])await p.exec(readFileSync("website/scripts/"+f,"utf8"))
    const u="11111111-1111-4111-8111-111111111111",v="22222222-2222-4222-8222-222222222222"
    const device="abcABCDEFGHIJK_1234567890:abcdefghijklmnop"
    const call=async(sql,args)=>(await p.query(sql,args)).rows
    await p.exec("set role anon")
    await assert.rejects(()=>call("select * from public.unibix_fcm_devices"),/permission denied/)
    await assert.rejects(()=>call("select public.unibix_fcm_register($1,$2,$3)",[u,"a".repeat(16),device]),/permission denied/)
    await p.exec("set role service_role")
    assert.equal((await call("select public.unibix_fcm_register($1,$2,$3) state",[u,"a".repeat(16),device]))[0].state,"ok")
    assert.equal((await call("select public.unibix_fcm_register($1,$2,$3) state",[v,"b".repeat(16),device]))[0].state,"conflict")
    const d=(await call("select public.unibix_fcm_preview($1,'Campus','Update','home') v",[u]))[0].v
    assert.equal(d.eligibleCount,1)
    await call("select public.unibix_fcm_register($1,$2,$3)",[v,"b".repeat(16),device+"2"])
    assert.equal((await call("select public.unibix_fcm_enqueue($1,$2,$3) state",[v,d.id,1]))[0].state,"missing")
    assert.equal((await call("select public.unibix_fcm_enqueue($1,$2,$3) state",[u,d.id,2]))[0].state,"changed")
    for(let i=0;i<2;i++)assert.equal((await call("select public.unibix_fcm_enqueue($1,$2,$3) state",[u,d.id,1]))[0].state,"queued")
    assert.equal((await call("select * from public.unibix_fcm_claim($1,$2,12)",[v,d.id])).length,0)
    const claimed=await call("select * from public.unibix_fcm_claim($1,$2,12)",[u,d.id])
    assert.equal(claimed.length,1)
    assert.equal(claimed[0].title,"Campus")
    assert.equal((await call("select * from public.unibix_fcm_claim($1,$2,12)",[u,d.id])).length,0)
    await call("update public.unibix_fcm_deliveries set claimed_at=now()-interval '3 minutes' where campaign_id=$1",[d.id])
    assert.equal((await call("select * from public.unibix_fcm_claim($1,$2,12)",[u,d.id])).length,0)
    assert.deepEqual(await call("select status from public.unibix_fcm_deliveries where campaign_id=$1",[d.id]),[{status:"unknown"}])
  }finally{await p.close()}
})
