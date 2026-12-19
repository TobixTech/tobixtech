const test=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path"), ts=require("typescript")
const base=path.join(__dirname,"..")
function load(file,stubs={},env={}){
  const code=ts.transpileModule(fs.readFileSync(path.join(base,file),"utf8"),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
  }).outputText
  const m={exports:{}}
  new Function("exports","require","module","process",code)(m.exports,k=>Object.hasOwn(stubs,k)?stubs[k]:require(k),m,{env})
  return m.exports
}
const UID="baab2f8e-fb1b-46ae-9c04-8be315f39ef6"
const OTHER="ce37909b-c044-47e8-9582-cceaf4396670"
const ID="051a43fc-e80b-4f77-91f9-6f40d621d969"
const when="2026-12-07T12:00:00.000Z"
const identity={userId:UID,email:"student@example.net"}, owner={auth_user_id:UID}
const api=(flag="1")=>load("website/lib/unibix/app-support-v12.ts",{"server-only":{}},{UNIBIX_APP_SUPPORT_ENABLED:flag})
const mobile=load("src/app-support/model.ts")
const ticket=(extra={})=>({id:ID,owner_uid:UID,kind:"ticket",category:"technical",rating:null,subject:"App freezes",message:"The app froze after opening settings.",student_reply:null,status:"received",revision:1,created_at:when,updated_at:when,
  resolved_by:null,...extra})
const request=(body,origin="https://tobixfuoye.com.ng")=>new Request("https://tobixfuoye.com.ng/api/admin/unibix/app-support",{
  method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(body)
})
function dbFixture(options={}){
  const logs=[]
  const b={
    select:v=>{logs.push(["select",v]);return b}, eq:(k,v)=>{logs.push(["eq",k,v]);return b},
    order:(k,v)=>{logs.push(["order",k,v]);return b}, limit:async n=>{logs.push(["limit",n]);return {data:options.rows??[ticket()],error:null}},
    range:async(a,z)=>{logs.push(["range",a,z]);return {data:options.rows??[ticket()],error:null}},
    maybeSingle:async()=>logs.some(x=>x[0]==="update")?{data:options.updated??ticket({status:"resolved",revision:2,student_reply:"Thanks, this is fixed."}),error:null}:{data:options.existing??ticket(),error:null},
    update:v=>{logs.push(["update",v]);return b},
  }
  return {db:{from:t=>{logs.push(["from",t]);return b},
    rpc:async(name,args)=>{logs.push(["rpc",name,args]);return {data:options.rpc??{result:"recorded",id:ID},error:null}}},logs}
}
function admin(db,getUser,feature=api()){
  return load("website/app/api/admin/unibix/app-support/route.ts",{
    "@/lib/supabase/server":{createClient:async()=>({auth:{getUser:async()=>({data:{user:getUser()}})}})},
    "@/lib/supabase/service":{createServiceClient:()=>db},
    "@/lib/admin-role":{hasTrustedAdminRole:u=>u.app_metadata?.is_admin===true},
    "@/lib/unibix/app-support-v12":feature,
  }).POST
}
test("student inbox uses verified owner, is no-store and strips server ownership metadata",async()=>{
  const {db,logs}=dbFixture()
  assert.equal((await api("0").appSupportApi(db,identity,owner,"app-support-overview",{})).status,503)
  assert.equal((await api().appSupportApi(db,identity,{auth_user_id:OTHER},"app-support-overview",{})).status,403)
  assert.equal(logs.length,0)
  const result=await api().appSupportApi(db,identity,owner,"app-support-overview",{p_owner:OTHER})
  assert.equal(result.status,200)
  assert.equal(result.headers.get("cache-control"),"private, no-store")
  assert.deepEqual(logs[2],["eq","owner_uid",UID])
  const json=await result.json()
  assert.equal(json.items[0].owner_uid,undefined)
  assert.equal(json.items[0].resolved_by,undefined)
  assert.equal(mobile.parseSupportOverview(json)[0].status,"received")
})
test("mobile submissions reject invalid input and return only a receipt or a bounded limit",async()=>{
  const {db,logs}=dbFixture()
  const f=api().appSupportApi
  assert.equal((await f(db,identity,owner,"app-support-review",{p_rating:6,p_message:"no"})).status,400)
  assert.equal((await f(db,identity,owner,"app-support-ticket",{p_subject:"Hi\nInbox",p_category:"unknown",p_message:"!"})).status,400)
  assert.equal(logs.length,0)
  const result=await f(db,identity,owner,"app-support-review",{p_rating:4,p_message:"Good",p_owner:OTHER})
  assert.equal(result.status,201)
  assert.equal(mobile.parseSupportReply(await result.json()),ID)
  assert.deepEqual(logs[0],["rpc","unibix_app_support_submit",{p_owner:UID,p_kind:"review",p_category:null,p_subject:null,p_rating:4,p_message:"Good"}])
  const limited=dbFixture({rpc:{result:"limited"}})
  assert.equal((await f(limited.db,identity,owner,"app-support-ticket",{p_subject:"Legitimate ticket",p_category:"other",p_message:"Please help with this issue."})).status,429)
})
test("admin route rejects cross-origin, unconfirmed, student and flag-off before database",async()=>{
  const {db,logs}=dbFixture()
  let user={id:UID,email_confirmed_at:when,app_metadata:{is_admin:false}}
  let post=admin(db,()=>user)
  assert.equal((await post(request({action:"list"},"https://outside.example"))).status,403)
  assert.equal((await post(request({action:"list"}))).status,403)
  user.app_metadata.is_admin=true;user.email_confirmed_at=null
  assert.equal((await post(request({action:"list"}))).status,403)
  user.email_confirmed_at=when
  assert.equal((await admin(db,()=>user,api("0"))(request({action:"list"}))).status,503)
  assert.equal(logs.length,0)
})
test("admin inbox can acknowledge a current ticket and reply, but stale revision cannot overwrite",async()=>{
  const fixture=dbFixture()
  const post=admin(fixture.db,()=>({id:OTHER,email_confirmed_at:when,app_metadata:{is_admin:true}}))
  const justList=await post(request({action:"list",kind:"ticket",status:"received"}))
  assert.equal(justList.status,200)
  assert.ok(fixture.logs.some(x=>x[0]==="range"&&x[1]===0&&x[2]===25))
  assert.equal((await post(request({action:"update",id:ID,revision:2,status:"resolved"}))).status,409)
  assert.equal(fixture.logs.filter(x=>x[0]==="update").length,0)
  const updated=await post(request({action:"update",id:ID,revision:1,status:"resolved",reply:"Thanks, this is fixed."}))
  assert.equal(updated.status,200)
  const json=await updated.json()
  assert.equal(json.item.reply,"Thanks, this is fixed.")
  assert.equal(json.item.resolved_by,undefined)
  assert.equal(fixture.logs.find(x=>x[0]==="update")[1].resolved_by,OTHER)
  assert.ok(fixture.logs.some(x=>x[0]==="eq"&&x[1]==="revision"&&x[2]===1))
})
test("app rejects duplicate, malformed or unexpected review reply payloads",()=>{
  const row=api().appSupportCard(ticket())
  assert.equal(mobile.parseSupportOverview({items:[row,row]}),null)
  assert.equal(mobile.parseSupportOverview({items:[{...row,status:"closed"}]}),null)
  assert.equal(mobile.parseSupportOverview({items:[{...row,kind:"review",rating:4,category:null,subject:null,reply:"Unexpected."}]}),null)
})
const pgPath=process.env.UNIBIX_PGLITE_PATH||"@electric-sql/pglite"
let possible=true
try{require.resolve(pgPath)}catch{possible=false}
test("isolated Postgres: migration replay, RLS, valid rating, idempotent retries and enforced limit",{skip:!possible},async()=>{
  const {PGlite}=require(pgPath), db=new PGlite()
  try{
    await db.exec(`create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role bypassrls;
      grant usage on schema public to anon,authenticated,service_role;
      insert into auth.users values ('${UID}'),('${OTHER}');`)
    const migration=fs.readFileSync(path.join(base,"website/scripts/310_unibix_app_feedback_support.sql"),"utf8")
    await db.exec(migration);await db.exec(migration)
    const insert=async(owner,kind,category,rating,title,message)=>(await db.query(
      "select public.unibix_app_support_submit($1::uuid,$2,$3,$4::smallint,$5,$6) as result",[owner,kind,category,rating,title,message])).rows[0].result
    for(const role of ["anon","authenticated"]){
      await db.exec(`set role ${role}`)
      await assert.rejects(db.query("select message from public.unibix_app_support"),/permission denied/)
      await assert.rejects(insert(UID,"review",null,3,null,""),/permission denied/)
    }
    await db.exec("set role service_role")
    const a=await insert(UID,"review",null,5,null,"Good")
    const b=await insert(UID,"review",null,5,null,"Good")
    assert.equal(a.result,"recorded");assert.equal(b.result,"existing");assert.equal(a.id,b.id)
    assert.equal((await insert(UID,"review",null,4,null,"New review")).result,"recorded")
    assert.equal((await insert(UID,"review",null,2,null,"Third review")).result,"limited")
    assert.equal((await insert(OTHER,"review",null,5,null,"Good")).result,"recorded")
    assert.equal((await insert(UID,"review",null,6,null,"")).result,"invalid")
    for(let i=0;i<4;i++)assert.equal((await insert(UID,"ticket","cbt",null,"Ticket "+i,"Detailed sample message "+i)).result,"recorded")
    assert.equal((await insert(UID,"ticket","cbt",null,"Other request","Detailed late sample message")).result,"limited")
    assert.equal((await db.query("select count(*)::int count from public.unibix_app_support")).rows[0].count,7)
  }finally{await db.close()}
})
