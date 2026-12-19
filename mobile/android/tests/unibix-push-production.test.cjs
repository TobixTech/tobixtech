const {readFileSync}=require("node:fs")
const {test}=require("node:test")
const assert=require("node:assert/strict")
const ts=require("typescript")
const vm=require("node:vm")
const crypto=require("node:crypto")
const path=require("node:path")
const uid="11111111-1111-4111-8111-111111111111",other="22222222-2222-4222-8222-222222222222"
const device="abcdefghijklmnopqrstuvwxyz:0123456789ABCDEFG"
const install="1a2b3c4d5e6f0123"

function load(file,requires={},env={}){
  const source=readFileSync(file,"utf8")
  const result=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
  const e={}
  vm.runInNewContext(result,{exports:e,require:x=>{
    if(x==="server-only")return {}
    if(x==="node:crypto")return crypto
    if(x in requires)return requires[x]
    if(x==="next/headers")return {headers:async()=>new Headers()}
    if(x==="./ai-reply-push-payload.mjs"||x==="./urgent-campus-payload.mjs")return require(path.resolve(path.dirname(file),x))
    if(x==="./push-image"||x==="@/lib/unibix/push-image")return require("../website/lib/unibix/push-image.ts")
    throw Error(x)
  },Response,Request,URL,URLSearchParams,Headers,fetch,Date,AbortSignal,Buffer,process:{env}})
  return e
}
test("FCM OAuth signs fixed Google audience and sender only uses official project",async()=>{
  const {privateKey}=crypto.generateKeyPairSync("rsa",{modulusLength:2048,privateKeyEncoding:{type:"pkcs8",format:"pem"},publicKeyEncoding:{type:"spki",format:"pem"}})
  const {makeFcmSender,hasFcmConfig}=load("website/lib/unibix/fcm.ts",{},{
    UNIBIX_FCM_CLIENT_EMAIL:"unibix-delivery@unibix-to4184.iam.gserviceaccount.com",
    UNIBIX_FCM_PRIVATE_KEY:privateKey,
  })
  assert.equal(hasFcmConfig(),true)
  let calls=0
  const send=makeFcmSender(async(url,init)=>{
    calls++
    if(url==="https://oauth2.googleapis.com/token"){
      const grant=JSON.parse(Buffer.from(init.body.get("assertion").split(".")[1],"base64url").toString())
      assert.equal(grant.scope,"https://www.googleapis.com/auth/firebase.messaging")
      assert.equal(grant.aud,url)
      assert.equal(grant.iss,"unibix-delivery@unibix-to4184.iam.gserviceaccount.com")
      return Response.json({access_token:"fake.OAuth.token.for.UnitTestsOnly",expires_in:3600})
    }
    assert.equal(url,"https://fcm.googleapis.com/v1/projects/unibix-to4184/messages:send")
    assert.equal(init.redirect,"error")
    const b=JSON.parse(init.body)
    assert.equal(b.validate_only,true)
    assert.equal(b.message.token,device)
    assert.equal(b.message.android.notification.channel_id,"unibix-fuoye-announcements")
    return Response.json({name:"projects/unibix-to4184/messages/test"})
  })
  assert.equal((await send(device,{title:"Campus",body:"Update"},true)).status,"accepted")
  assert.equal((await send(device,{title:"Campus",body:"Update"},true)).status,"accepted")
  assert.equal(calls,3)
})
test("invalidated install token is distinct from ambiguous delivery",async()=>{
  const {makeFcmSender}=load("website/lib/unibix/fcm.ts",{},{
    UNIBIX_FCM_ACCESS_TOKEN:"short-lived-token.fake.tests",
    UNIBIX_FCM_ACCESS_TOKEN_EXPIRES_AT:new Date(Date.now()+60_000).toISOString(),
  })
  const stale=makeFcmSender(async()=>Response.json({error:{details:[{errorCode:"UNREGISTERED"}]}},{status:404}))
  const wrongSender=makeFcmSender(async()=>Response.json({error:{details:[{errorCode:"SENDER_ID_MISMATCH"}]}},{status:403}))
  const timeout=makeFcmSender(async()=>{throw Error("Response lost")})
  const n={title:"Campus",body:"Update"}
  assert.equal((await stale(device,n)).status,"unregistered")
  assert.equal((await wrongSender(device,n)).status,"misconfigured")
  assert.equal((await timeout(device,n)).status,"retry")
})
test("register scope comes only from verified user and opt-out works with rollout off",async()=>{
  let writes=[]
  const db={rpc:async(...args)=>{writes.push(args);return {data:"ok"}},from:table=>({delete:()=>({eq:(key,v)=>({eq:async(k,x)=>{writes.push([table,key,v,k,x]);return{}}})})})}
  const reqs={"./identity":{uidPattern:/^[a-f0-9-]{36}$/},"./fcm":{hasFcmConfig:()=>true}}
  const live=load("website/lib/unibix/push-api.ts",reqs,{UNIBIX_PUSH_ENABLED:"1"}).pushApi
  const off=load("website/lib/unibix/push-api.ts",reqs,{}).pushApi
  assert.equal((await live(db,uid,"push-register",{installation:install,token:"bad"})).status,400)
  assert.equal(writes.length,0)
  assert.equal((await live(db,uid,"push-register",{installation:install,token:device,owner_uid:other})).status,200)
  assert.equal(writes[0][1].p_owner,uid)
  assert.equal((await off(db,uid,"push-register",{installation:install,token:device})).status,503)
  assert.equal((await off(db,uid,"push-disable",{installation:install,owner_uid:other})).status,200)
  assert.deepEqual(writes[1],["unibix_fcm_devices","owner_uid",uid,"installation",install])
})
test("dashboard dispatch rejects students, cross-origin and off mode before touching queue",async()=>{
  let user={id:uid,email_confirmed_at:new Date().toISOString(),app_metadata:{is_admin:false}}
  const requests=[]
  let canAuthenticate=true
  const apiFile="website/app/api/admin/unibix/push/route.ts"
  const stubs={
    "@/lib/supabase/server":{createClient:async()=>({auth:{getUser:async()=>({data:{user}})}})},
    "@/lib/supabase/service":{createServiceClient:()=>({
      from(table){
        assert.equal(table,"unibix_fcm_announcements")
        const filters={}
        const query={select(column){assert.equal(column,"image_asset_id");return query},
          eq(key,value){filters[key]=value;return query},
          async maybeSingle(){assert.deepEqual(filters,{actor:uid,id:other});return {data:{image_asset_id:null}}}
        }
        return query
      },
      rpc:async(...args)=>{requests.push(args);return {data:[]}}
    })},
    "@/lib/admin-role":{hasTrustedAdminRole:u=>u.app_metadata?.is_admin===true},
    "@/lib/unibix/fcm":{hasFcmConfig:()=>true,makeFcmSender:()=>Object.assign(()=>{throw Error("No sends in this test")},{canAuthenticate:async()=>canAuthenticate})},
    "@/lib/unibix/identity":{uidPattern:/^[a-f0-9-]{36}$/},
  }
  const enable={UNIBIX_PUSH_ENABLED:"1",UNIBIX_PUSH_SEND_ENABLED:"1"}
  const live=load(apiFile,stubs,enable).POST
  const off=load(apiFile,stubs,{UNIBIX_PUSH_ENABLED:"1"}).POST
  const origin="https://tobixfuoye.com.ng"
  const req=(data,from=origin)=>new Request(origin+"/api/admin/unibix/push",{method:"POST",headers:{origin:from},body:JSON.stringify(data)})
  const confirmed={action:"dispatch",id:other,confirm:true}
  assert.equal((await live(req(confirmed))).status,403)
  user.app_metadata.is_admin=true
  assert.equal((await off(req(confirmed))).status,503)
  assert.equal((await live(req(confirmed,"https://elsewhere.example"))).status,403)
  assert.equal((await live(req({...confirmed,confirm:false}))).status,400)
  assert.equal(requests.length,0)
  canAuthenticate=false
  assert.equal((await live(req(confirmed))).status,503)
  assert.equal(requests.length,0)
  canAuthenticate=true
  assert.equal((await live(req(confirmed))).status,200)
  assert.equal(requests[0][0],"unibix_fcm_claim")
  assert.equal(requests[0][1].p_actor,uid)
  assert.equal(requests[0][1].p_limit,12)
})
