const {test}=require("node:test")
const assert=require("node:assert/strict")
const {readFileSync}=require("node:fs")
const ts=require("typescript")
const vm=require("node:vm")
const uid="11111111-1111-4111-8111-111111111111", qid="22222222-2222-4222-8222-222222222222",
  profile="33333333-3333-4333-8333-333333333333", listing="44444444-4444-4444-8444-444444444444",
  closed="55555555-5555-4555-8555-555555555555", client="66666666-6666-4666-8666-666666666666",
  client2="77777777-7777-4777-8777-777777777777", client3="88888888-8888-4888-8888-888888888888"
const identity={userId:uid,email:"student@example.test"}
const owner={id:profile,auth_user_id:uid}
const idRx=/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i
const body="This listing is no longer accurate."
const env={UNIBIX_HOSTEL_REPORTS_ENABLED:"1"}
function load(file,stubs={},config=env){
  const e={}
  const output=ts.transpileModule(readFileSync(file,"utf8"),{compilerOptions:{
    target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
  vm.runInNewContext(output,{exports:e,require:x=>{
    if(x==="server-only")return {}
    if(x==="./identity"||x==="@/lib/unibix/identity")return {uidPattern:idRx}
    if(x in stubs)return stubs[x]
    throw Error(x)
  },Response,Request,URL,Buffer,process:{env:config}})
  return e
}

test("native report validates verified ownership, listing key, reason and bounds; never forwards owner or details back",async()=>{
  const input={listing,clientId:client,reason:"misleading",details:"  "+body+" ",reporter:qid,contact:"not-collected"}
  const calls=[]
  const db={rpc:async(...args)=>{calls.push(args);return {data:{ok:true,ticket:profile,details:"must-not-echo"}}}}
  const name="website/lib/unibix/hostel-report-v12.ts"
  const l=load(name)
  const invoke=(args,o=owner)=>l.hostelReportApi(db,identity,o,"hostel-report-submit",args)
  assert.equal(l.isHostelReportAction("hostel-report-submit"),true)
  assert.equal(l.isHostelReportAction("hostel-report-list"),false)
  assert.equal((await invoke(input,{...owner,auth_user_id:qid})).status,403)
  for(const patch of [{reason:"constructed"},{listing:"not-a-listing"},{details:"too short"},{details:"x".repeat(801)},{details:body+"\u202e"}])
    assert.equal((await invoke({...input,...patch})).status,400)
  const off=load(name,{},{}).hostelReportApi
  assert.equal((await off(db,identity,owner,"hostel-report-submit",input)).status,503)
  assert.equal(calls.length,0)
  const done=await invoke(input)
  assert.equal(done.status,201)
  assert.equal(done.headers.get("Cache-Control"),"private, no-store")
  assert.deepEqual(await done.json(),{ok:true,ticket:profile})
  assert.deepEqual(JSON.parse(JSON.stringify(calls)),[["unibix_hostel_report_submit",{
    p_actor:uid,p_listing:listing,p_client:client,p_reason:"misleading",p_details:body
  }]])
})
test("report form model requires a bounded description and a successful opaque reference",()=>{
  const m=load("src/hostel-report/model.ts")
  assert.equal(m.reportDetails("  "+body+" "),body)
  assert.equal(m.reportDetails("short"),null)
  assert.equal(m.reportDetails("x".repeat(801)),null)
  assert.equal(m.reportTicket({ok:false,ticket:profile}),null)
  assert.equal(m.reportTicket({ok:true,ticket:"arbitrary"}),null)
  assert.equal(m.reportTicket({ok:true,ticket:profile}),profile)
})
test("queue rejects non-staff and cross-origin requests, omits reporter identifiers, and checks staff status transitions",async()=>{
  let admin=false
  const observed=[]
  const rows=[{id:profile,listing_id:listing,listing_name:"Canonical Hostel",reason:"misleading",details:body,status:"new",version:1}]
  const db={
    from:(table)=>{ observed.push(["from",table]);return {
      select:(fields)=>{observed.push(["select",fields]);return {eq:()=>({order:()=>({order:()=>({range:async()=>({data:rows})})})})}}
    }},
    rpc:async(...args)=>{observed.push(args);return {data:{ok:true,version:2}}}
  }
  const stub={
    "@/lib/supabase/server":{createClient:async()=>({auth:{getUser:()=>({data:{user:{id:uid,email_confirmed_at:"yes",app_metadata:{admin}}}})}})},
    "@/lib/supabase/service":{createServiceClient:()=>db},
    "@/lib/admin-role":{hasTrustedAdminRole:user=>user.app_metadata.admin===true}
  }
  const h=load("website/app/api/admin/unibix/hostel-reports/route.ts",stub)
  const origin="https://tobixfuoye.com.ng"
  const req=(payload,from=origin)=>new Request(origin+"/api/admin/unibix/hostel-reports",{method:"POST",headers:{origin:from},body:JSON.stringify(payload)})
  const list={action:"list",status:"new",offset:0}
  assert.equal((await h.POST(req(list))).status,403)
  admin=true
  assert.equal((await h.POST(req(list,"https://wrong.example"))).status,403)
  assert.equal((await load("website/app/api/admin/unibix/hostel-reports/route.ts",stub,{}).POST(req(list))).status,503)
  assert.equal(observed.length,0)
  const live=await h.POST(req(list))
  assert.equal(live.status,200)
  assert.deepEqual(await live.json(),{items:rows,nextOffset:null})
  assert.doesNotMatch(observed[1][1],/reporter|client_id|email|contact/i)
  const update={action:"update",id:profile,status:"investigating",version:1,staff:qid}
  assert.equal((await h.POST(req({...update,version:0}))).status,400)
  assert.equal((await h.POST(req(update))).status,200)
  assert.equal(observed.at(-1)[0],"unibix_hostel_report_set_status")
  assert.equal(observed.at(-1)[1].p_staff,uid)
})
const pgPath=process.env.UNIBIX_PGLITE_PATH||"@electric-sql/pglite"
let pgAvailable=true
try{require.resolve(pgPath)}catch{pgAvailable=false}
test("isolated database keeps reports private, validates listings, dedupes, throttles and records audited changes",{skip:!pgAvailable},async()=>{
  const {PGlite}=require(pgPath)
  const db=new PGlite()
  try{
    const sql=async(q,p=[])=> (await db.query(q,p)).rows
    await db.exec(`create schema auth;create table auth.users(id uuid primary key);
      create table public.accommodations(id uuid primary key,name text,is_available boolean);
      create role anon;create role authenticated;create role service_role bypassrls;
      grant usage on schema public to anon,authenticated,service_role;
      grant select on public.accommodations to service_role;
      insert into auth.users values ('${uid}'),('${qid}');
      insert into public.accommodations values ('${listing}','Canonical Hostel',true),('${closed}','Unavailable Hostel',false);`)
    await db.exec(readFileSync("website/scripts/308_unibix_private_hostel_reports.sql","utf8"))
    const sub=async(actor,room,rid,reason="misleading",description=body)=>(await sql("select public.unibix_hostel_report_submit($1,$2,$3,$4,$5) result",[actor,room,rid,reason,description]))[0].result
    const edit=async(actor,report,version,status)=>(await sql("select public.unibix_hostel_report_set_status($1,$2,$3,$4) result",[actor,report,version,status]))[0].result
    for(const role of ["anon","authenticated"]){
      await db.exec("set role "+role)
      await assert.rejects(()=>sql("select * from public.unibix_hostel_reports"),/permission denied/)
      await assert.rejects(()=>sub(uid,listing,client),/permission denied/)
      await assert.rejects(()=>edit(uid,profile,1,"resolved"),/permission denied/)
    }
    await db.exec("set role service_role")
    assert.equal((await sub(uid,closed,client)).code,"not_found")
    const a=await sub(uid,listing,client)
    assert.equal(a.ok,true)
    assert.deepEqual(await sub(uid,listing,client),a)
    assert.equal((await sub(uid,listing,client,"other")).code,"conflict")
    assert.deepEqual(await sub(uid,listing,client2,"misleading","THIS listing   is no longer accurate."),a)
    const own=await sub(qid,listing,client)
    assert.notEqual(own.ticket,a.ticket)
    assert.equal((await sub(uid,listing,client2,"unsafe","The broken railing needs repair.")).ok,true)
    assert.equal((await sub(uid,listing,client3,"other","Another report before the limit resets.")).code,"rate")
    assert.deepEqual(await sql("select listing_name,status,version from public.unibix_hostel_reports where id=$1",[a.ticket]),[
      {listing_name:"Canonical Hostel",status:"new",version:1}
    ])
    assert.deepEqual(await edit(qid,a.ticket,1,"investigating"),{ok:true,version:2})
    assert.deepEqual(await edit(qid,a.ticket,1,"resolved"),{code:"conflict"})
    assert.deepEqual(await edit(qid,a.ticket,2,"resolved"),{ok:true,version:3})
    assert.deepEqual(await edit(qid,a.ticket,3,"dismissed"),{code:"conflict"})
    await db.exec("reset role")
    assert.deepEqual(await sql("select actor_uid,prior_status,status from public.unibix_hostel_report_events where report_id=$1 order by created_at",[a.ticket]),[
      {actor_uid:qid,prior_status:"new",status:"investigating"},
      {actor_uid:qid,prior_status:"investigating",status:"resolved"}
    ])
  }finally{await db.close()}
})
