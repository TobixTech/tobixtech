const { test }=require("node:test")
const assert=require("node:assert/strict")
const {readFileSync}=require("node:fs")
const ts=require("typescript")
const vm=require("node:vm")
const uid="11111111-1111-4111-8111-111111111111", v="22222222-2222-4222-8222-222222222222",
 w="33333333-3333-4333-8333-333333333333", profile="44444444-4444-4444-8444-444444444444",
 msg="55555555-5555-4555-8555-555555555555"
const preferences={area:"oye",sleep:"early",study:"quiet",budget:150000}
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
function load(file,env={}){
  const s=ts.transpileModule(readFileSync(file,"utf8"),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
  const exp={}
  vm.runInNewContext(s,{exports:exp,require:name=>{
    if(name==="server-only")return {}
    if(name==="./identity")return {uidPattern:uuid}
    throw Error(name)
  },Response,Request,process:{env}})
  return exp
}
test("gateway permits only verified ownership, an enabled rollout and typed actions",async()=>{
  const live=load("website/lib/unibix/roommates-v12.ts",{UNIBIX_ROOMMATES_ENABLED:"1"})
  const off=load("website/lib/unibix/roommates-v12.ts")
  const calls=[]
  const db={rpc:async(rpc,args)=>{calls.push([rpc,args]);return {data:{ok:true}}}}
  const actor={userId:uid,email:"student@example.test"}
  const owner={id:profile,name:"Official Student",auth_user_id:uid}
  assert.equal(live.isRoommatesAction("roommates-send"),true)
  assert.equal(live.isRoommatesAction("constructor"),false)
  assert.equal((await live.roommatesApi(db,actor,{...owner,auth_user_id:v},"roommates-home",{})).status,403)
  assert.equal((await off.roommatesApi(db,actor,owner,"roommates-home",{})).status,503)
  assert.equal((await live.roommatesApi(db,actor,owner,"roommates-save",{...preferences,budget:1,discoverable:true})).status,400)
  assert.equal((await live.roommatesApi(db,actor,owner,"roommates-save",preferences)).status,400)
  assert.equal(calls.length,0)
  const r=await live.roommatesApi(db,actor,owner,"roommates-save",{
    ...preferences,discoverable:true,ownerId:v,name:"not my verified name",session_id:"arbitrary-old-session",email:"do-not-store@example.test",
  })
  assert.equal(r.status,200)
  assert.equal(r.headers.get("Cache-Control"),"private, no-store")
  const [rpc,args]=calls[0]
  assert.equal(rpc,"unibix_roommate_op")
  assert.deepEqual(JSON.parse(JSON.stringify(args)),{p_actor:uid,p_op:"save",p_input:{name:"Official",...preferences}})
  assert.equal((await live.roommatesApi(db,actor,owner,"roommates-send",{match:v,clientId:msg,body:"hi\u202Ebad"})).status,400)
  assert.equal((await live.roommatesApi(db,actor,owner,"roommates-chat",{match:"known-legacy-session-token"})).status,400)
  assert.equal(calls.length,1)
})
test("client rejects malformed state and will not display candidates before consent",()=>{
  const p=load("src/roommates/model.ts")
  assert.equal(p.readBudget("150000"),150000)
  for(const value of ["Infinity","12e5","15000000","1000","₦200,000"])assert.equal(p.readBudget(value),null)
  assert.throws(()=>p.readHome({profile:{budget:-1},matches:null,candidates:[]}))
  const raw={id:v,name:"Femi",...preferences,owner_id:v,phone:"not-allowed"}
  const no=p.readHome({profile:{...preferences,active:false,listed:false},matches:null,candidates:[raw]})
  assert.equal(no.candidates.length,0)
  const yes=p.readHome({profile:{...preferences,active:true,listed:true},matches:null,candidates:[raw]})
  assert.equal(yes.candidates.length,1)
  assert.equal("owner_id" in yes.candidates[0],false)
  assert.equal("phone" in yes.candidates[0],false)
})
const pgPath=process.env.UNIBIX_PGLITE_PATH||"@electric-sql/pglite"
let pgAvailable=true
try{require.resolve(pgPath)}catch{pgAvailable=false}
test("database keeps enrollment private and opens chat only after both members consent",{skip:!pgAvailable},async()=>{
  const {PGlite}=require(pgPath)
  const db=new PGlite()
  try{
    await db.exec(`create schema auth; create table auth.users(id uuid primary key);
      create role anon; create role authenticated; create role service_role bypassrls;
      grant usage on schema public to anon,authenticated,service_role;
      insert into auth.users values ('${uid}'),('${v}'),('${w}');`)
    await db.exec(readFileSync("website/scripts/302_unibix_roommates_verified.sql","utf8"))
    const op=async(actor,action,input={})=>(await db.query("select public.unibix_roommate_op($1,$2,$3) result",[actor,action,JSON.stringify(input)])).rows[0].result
    for(const role of ["anon","authenticated"]){
      await db.exec("set role "+role)
      await assert.rejects(()=>db.query("select * from public.unibix_roommate_profiles"),/permission denied/)
      await assert.rejects(()=>db.query("select * from public.unibix_roommate_messages"),/permission denied/)
      await assert.rejects(()=>op(uid,"home"),/permission denied/)
    }
    await db.exec("set role service_role")
    const save=(actor,name)=>op(actor,"save",{...preferences,name})
    assert.deepEqual(await op(uid,"home"),{profile:null,matches:null,candidates:[]})
    assert.deepEqual(await op(uid,"save",{...preferences,name:"Ada",budget:"invalid budget"}),{code:"bad"})
    await save(uid,"Ada");await save(v,"Femi");await save(w,"Bisi")
    const initial=await op(uid,"home")
    assert.equal(initial.candidates.length,2)
    const candidate=initial.candidates.find(item=>item.name==="Femi")
    assert.notEqual(candidate.id,v)
    assert.equal("owner_id" in candidate,false)
    assert.equal((await op(uid,"invite",{candidate:v})).code,"not_found")
    assert.deepEqual(await op(uid,"invite",{candidate:candidate.id}),{ok:true})
    const waiting=(await op(uid,"home")).matches
    assert.equal(waiting.outgoing,true)
    assert.equal((await op(v,"home")).matches.outgoing,false)
    assert.equal((await op(uid,"decide",{match:waiting.id,decision:"accept"})).code,"not_found")
    assert.equal((await op(w,"decide",{match:waiting.id,decision:"accept"})).code,"not_found")
    assert.equal((await op(uid,"send",{match:waiting.id,body:"Too soon",clientId:msg})).code,"not_found")
    assert.deepEqual(await op(v,"decide",{match:waiting.id,decision:"accept"}),{ok:true})
    assert.equal((await op(w,"chat",{match:waiting.id})).code,"not_found")
    assert.deepEqual(await op(uid,"send",{match:waiting.id,body:"Hi from Ada",clientId:msg}),{ok:true})
    assert.deepEqual(await op(uid,"send",{match:waiting.id,body:"Hi from Ada",clientId:msg}),{ok:true})
    const chat=await op(v,"chat",{match:waiting.id})
    assert.equal(chat.messages.length,1)
    assert.equal(chat.messages[0].mine,false)
    assert.equal(chat.messages[0].body,"Hi from Ada")
    assert.equal("sender" in chat.messages[0],false)
    assert.equal((await op(uid,"chat",{match:waiting.id})).messages[0].mine,true)
    assert.deepEqual(await op(v,"disconnect",{match:waiting.id,block:true}),{ok:true})
    assert.equal((await op(uid,"chat",{match:waiting.id})).code,"not_found")
    assert.equal((await op(uid,"home")).candidates.some(c=>c.name==="Femi"),false)
    assert.equal((await op(uid,"invite",{candidate:candidate.id})).code,"not_found")
    await op(w,"pause")
    assert.equal((await op(uid,"home")).candidates.length,0)
  }finally{await db.close()}
})
