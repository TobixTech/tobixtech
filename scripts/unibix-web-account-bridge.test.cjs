// Execute the actual server-route implementation against isolated mock adapters.
// Node 22.13+ supports stripping the project's erasable TypeScript syntax.
const test=require("node:test"),assert=require("node:assert/strict")
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm")
const {stripTypeScriptTypes}=require("node:module"),crypto=require("node:crypto")
const source=fs.readFileSync(path.join(__dirname,"../lib/unibix/account-bridge.ts"),"utf8")
const APP="https://app.unibix.com.ng",HUB="https://tobixfuoye.com.ng",ROOT="/api/unibix/account-bridge"
const A={id:"00000000-0000-4000-8000-000000000001",email:"campus@example.test",email_confirmed_at:"2026-12-24T00:00:00Z"}
const B={id:"00000000-0000-4000-8000-000000000002",email:"different@example.test",email_confirmed_at:"2026-12-24T00:00:00Z"}
const PROFILE={id:"00000000-0000-4000-8000-000000000003",name:"Tobix <Campus>",auth_user_id:A.id,email:A.email}
const startName="__Host-ubx_sso_start",consentName="__Host-ubx_sso_consent",receiptName="__Host-ubx_sso_receipt"
const hash=v=>crypto.createHash("sha256").update(v).digest("hex")
class Result{
 constructor(body,opts={}){this.body=body;this.status=opts.status||200;this.headers=opts.headers||{};Object.defineProperty(this.headers,"set",{value:(k,v)=>{this.headers[k]=v},enumerable:false});this.cookies=new Map();this.cookies.set=(k,v,o)=>{Map.prototype.set.call(this.cookies,k,{value:v,options:o})}}
 static redirect(url,opts){const r=new Result(null,opts);r.headers={...r.headers,Location:url};return r}
}
function fixture(){
 let users=new Map([[A.id,A],[B.id,B]]),profiles=[{...PROFILE}],rows=new Map(),current=null,generated=0,exchanged=0,authReads=0,badMint=false,badExchange=false,rateLimited=false,startLimited=false,legacy=null
 function chain(table){
  let operation="select",payload={},filters=[]
  const q={
   select(){return q},eq(k,v){filters.push(r=>r[k]===v);return q},is(k,v){filters.push(r=>r[k]===v);return q},
   gt(k,v){filters.push(r=>r[k]>v);return q},lt(k,v){filters.push(r=>r[k]<v);return q},
   update(value){operation="update";payload=value;return q},insert(value){operation="insert";payload=value;return q},delete(){operation="delete";return q},
   maybeSingle(){return Promise.resolve(run(true))},then(resolve,reject){return Promise.resolve(run(false)).then(resolve,reject)}
  }
  function run(single){
   let values=table==="user_profiles"?profiles:[...rows.values()]
   if(operation==="insert"){let row={consent_hash:null,auth_user_id:null,profile_id:null,authorization_hash:null,approved_at:null,expires_at:new Date(Date.now()+300000).toISOString(),...payload};rows.set(row.request_hash,row);return {data:null,error:null}}
   values=values.filter(r=>filters.every(f=>f(r)))
   if(operation==="update")values.forEach(r=>Object.assign(r,payload))
   if(operation==="delete")values.forEach(r=>rows.delete(r.request_hash))
   return {data:single?values[0]?{...values[0]}:null:values,error:null}
  }
  return q
 }
 const db={from:chain,rpc:async (name,p)=>{assert.equal(name,"unibix_web_handoff_start");if(startLimited)return {data:"rate_limited",error:null};if(p.p_previous_request&&rows.get(p.p_previous_request)?.verifier_hash===p.p_previous_verifier)rows.delete(p.p_previous_request);await chain("handoffs").insert({request_hash:p.p_request_hash,verifier_hash:p.p_verifier_hash,return_view:p.p_return_view,destination_profile_id:p.p_destination_profile_id});return {data:"ok",error:null}},auth:{admin:{getUserById:async id=>({data:{user:users.get(id)||null},error:null}),generateLink:async ({email})=>{generated++;assert.equal(email,A.email);if(rateLimited)return {data:{user:null,properties:null},error:{status:429}};return {data:{user:badMint?B:A,properties:{hashed_token:"private-auth-hash"}},error:null}}}}}
 const createClient=async()=>({auth:{getUser:async()=>{authReads++;return {data:{user:current},error:current?null:{name:"AuthSessionMissingError"}}}}})
 const createServerClient=(_url,_key,opts)=>({auth:{verifyOtp:async args=>{exchanged++;assert.equal(args.token_hash,"private-auth-hash");opts.cookies.setAll([{name:"supabase-session",value:"private-session-value",options:{path:"/"}}]);const user=badExchange?B:A;return {data:{user,session:{user}},error:null}}}})
 const stripped=stripTypeScriptTypes(source.replace(/^import .*\n/gm,"").replace(/^export /gm,""),{mode:"strip"})
 const sandbox={...crypto,NextRequest:Request,NextResponse:Result,createClient,createServiceClient:()=>db,createServerClient,verifiedOwner:async()=>legacy,profileCookie:id=>({name:"verified-profile",value:id,options:{path:"/"}}),URL,URLSearchParams,TextDecoder,Date,process:{env:{NEXT_PUBLIC_SUPABASE_URL:"https://fake.invalid",NEXT_PUBLIC_SUPABASE_ANON_KEY:"fake",SUPABASE_SERVICE_ROLE_KEY:"synthetic-test-secret"}}}
 const route=vm.runInNewContext(stripped+"\n;({start,approvePage,approve,receive,finishPage,finish})",sandbox)
 function req(url,method="GET",origin,fields={},cookies={}){
  const r=new Request(url,{method,headers:{...(origin?{Origin:origin}:{}),...(method==="POST"?{"Content-Type":"application/x-www-form-urlencoded"}:{})},...(method==="POST"?{body:new URLSearchParams(fields)}:{})})
  r.cookies={get:k=>cookies[k]?{name:k,value:cookies[k]}:undefined,getAll:()=>Object.entries(cookies).map(([name,value])=>({name,value}))}
  return r
 }
 const getCookie=(r,name)=>r.cookies.get(name)?.value
 const value=(r,name)=>r.body.match(new RegExp('name="'+name+'" value="([^"]+)"'))?.[1]
 async function begin(from="me"){
  current=null
  const r=await route.start(req(APP+ROOT+"/start","POST",APP,{from}))
  assert.equal(r.status,303)
  assert.equal(new URL(r.headers.Location).origin,HUB)
  assert.equal(new URL(r.headers.Location).pathname,"/uni/connect")
  return {url:r.headers.Location,state:new URL(r.headers.Location).searchParams.get("request"),start:getCookie(r,startName)}
 }
 async function authorize(s){
  current=A
  const consent=await route.approvePage(req(s.url))
  assert.equal(consent.status,200)
  assert.match(consent.body,/Continue as Tobix &#60;Campus&#62;/)
  const c=getCookie(consent,consentName)
  const approve=await route.approve(req(HUB+"/uni/connect","POST",HUB,{request:s.state},{[consentName]:c}))
  assert.equal(approve.status,200)
  assert.equal(value(approve,"request"),s.state)
  return {...s,consent:c,grant:value(approve,"grant"),approval:approve}
 }
 async function receive(s,override={}){
  return route.receive(req(APP+ROOT+"/receive","POST",HUB,{request:s.state,grant:s.grant},{[startName]:s.start,...override}))
 }
 async function final(s,receipt,who=null){
  current=who
  return route.finish(req(APP+ROOT+"/finish","POST",APP,{}, {[startName]:s.start,[receiptName]:receipt}))
 }
 return {route,req,rows,profiles,users,begin,authorize,receive,final,getCookie,value,
 get generated(){return generated},get exchanged(){return exchanged},get authReads(){return authReads},changeUser:u=>{current=u},badMint:()=>{badMint=true},badExchange:()=>{badExchange=true},rateLimit:()=>{rateLimited=true},startLimit:()=>{startLimited=true},legacy:id=>{legacy=id}}
}
test("same browser: verified consent, opaque posted grant, canonical account, one-time claim, no token URLs",async()=>{
 const f=fixture(),s=await f.authorize(await f.begin("attempts"))
 assert.match(s.approval.body,/method="post"/);assert(!s.approval.headers.Location)
 assert(!s.url.includes(A.email));assert(!s.url.includes(s.grant))
 const row=[...f.rows.values()][0]
 assert.equal(row.request_hash,hash(s.state));assert.equal(row.authorization_hash,hash(s.grant))
 assert(!JSON.stringify(row).includes(A.email))
 const got=await f.receive(s),receipt=f.getCookie(got,receiptName)
 assert.equal(got.headers.Location,APP+ROOT+"/finish")
 const second=await f.route.finishPage(f.req(APP+ROOT+"/finish","GET",undefined,{}, {[startName]:s.start,[receiptName]:receipt}))
 assert.match(second.body,/Finishing your sign-in/);assert(!second.body.includes(s.grant))
 const result=await f.final(s,receipt)
 assert.equal(result.headers.Location,APP+"/#attempts")
 assert.equal(f.getCookie(result,"verified-profile"),PROFILE.id)
 assert.equal(f.getCookie(result,"supabase-session"),"private-session-value")
 assert.equal(f.generated,1);assert.equal(f.exchanged,1);assert.equal(f.rows.size,0)
 assert.notEqual((await f.final(s,receipt)).status,303)
})
test("no verified source session: explicit OTP fallback, no auth issuance",async()=>{
 const f=fixture(),s=await f.begin()
 f.changeUser(null)
 const r=await f.route.approvePage(f.req(s.url))
 assert.match(r.body,/Verify email in UniBix/);assert(!r.body.includes(A.email));assert.equal(f.generated,0)
})
test("unowned or mismatched email profile cannot be adopted",async()=>{
 const f=fixture(),s=await f.begin()
 f.changeUser(A);f.profiles[0].auth_user_id=B.id
 const r=await f.route.approvePage(f.req(s.url))
 assert.match(r.body,/not linked yet/);assert.equal(f.generated,0)
})
test("source account switch after consent and unsolicited origin are rejected",async()=>{
 const f=fixture(),s=await f.begin();f.changeUser(A)
 const c=await f.route.approvePage(f.req(s.url))
 f.changeUser(B)
 const fields={request:s.state},cookies={[consentName]:f.getCookie(c,consentName)}
 assert.equal((await f.route.approve(f.req(HUB+"/uni/connect","POST","https://evil.test",fields,cookies))).status,403)
 assert.notEqual((await f.route.approve(f.req(HUB+"/uni/connect","POST",HUB,fields,cookies))).status,200)
 assert.equal(f.generated,0)
})
test("cross-browser, altered grant, and untrusted-origin receive cannot exchange",async()=>{
 const f=fixture(),s=await f.authorize(await f.begin())
 assert.notEqual((await f.receive(s,{[startName]:""})).status,303)
 assert.notEqual((await f.receive({...s,grant:"a".repeat(43)})).status,303)
 assert.equal((await f.route.receive(f.req(APP+ROOT+"/receive","POST","https://evil.test",{request:s.state,grant:s.grant},{[startName]:s.start}))).status,403)
 assert.equal(f.generated,0)
})
test("expired request and replayed consent cannot issue grants",async()=>{
 const f=fixture(),s=await f.authorize(await f.begin())
 const repeat=await f.route.approve(f.req(HUB+"/uni/connect","POST",HUB,{request:s.state},{[consentName]:s.consent}))
 assert.notEqual(repeat.status,200)
 ;[...f.rows.values()][0].expires_at=new Date(Date.now()-500).toISOString()
 assert.notEqual((await f.receive(s)).status,303)
})
test("another destination account is never overwritten, same UID can resume without minting",async()=>{
 const f=fixture(),s=await f.authorize(await f.begin()),got=await f.receive(s),receipt=f.getCookie(got,receiptName)
 const other=await f.final(s,receipt,B)
 assert.equal(other.status,409);assert(!f.getCookie(other,"supabase-session"));assert.equal(f.generated,0)
 const same=await f.final(s,receipt,A)
 assert.equal(same.status,303);assert.equal(f.getCookie(same,"verified-profile"),PROFILE.id);assert.equal(f.generated,0)
})
test("generated or exchanged Auth user mismatch never writes buffered Auth cookies",async()=>{
 for(const kind of ["badMint","badExchange"]){
  const f=fixture(),s=await f.authorize(await f.begin()),got=await f.receive(s),receipt=f.getCookie(got,receiptName)
  f[kind]();const r=await f.final(s,receipt)
  assert.notEqual(r.status,303);assert(!f.getCookie(r,"supabase-session"));assert(!f.getCookie(r,"verified-profile"))
 }
})
test("changed profile after confirmation blocks issuance",async()=>{
 const f=fixture(),s=await f.authorize(await f.begin()),got=await f.receive(s),receipt=f.getCookie(got,receiptName)
 f.profiles[0].auth_user_id=B.id
 assert.notEqual((await f.final(s,receipt)).status,303);assert.equal(f.generated,0)
})
test("external origins and arbitrary return inputs rejected or mapped to fixed safe route",async()=>{
 const f=fixture()
 assert.equal((await f.route.start(f.req(APP+ROOT+"/start","POST","https://evil.test",{from:"https://evil.test"}))).status,403)
 const s=await f.authorize(await f.begin("https://evil.test")),got=await f.receive(s),result=await f.final(s,f.getCookie(got,receiptName))
 assert.equal(result.headers.Location,APP+"/#me")
})
test("public entry uses explicit POST only for app origin, legacy account and profile flow remain",()=>{
 const home=fs.readFileSync(path.join(__dirname,"../public/uni-assets/home.js"),"utf8")
 const helper=home.slice(home.indexOf("function accountEntry("),home.indexOf("function read(k,f)"))
 const run=origin=>vm.runInNewContext(helper+";accountEntry",{location:{origin}})
 assert.match(run(APP)("Continue"),/method="post".*account-bridge\/start/)
 assert.match(run(HUB)("Continue"),/href="\/uni\/account"/)
 assert.match(run(APP)("Link","me",true),/href="\/uni\/account"/)
 assert.match(home,/accountEntry\('Continue with TobixFUOYE /)
 assert.match(home,/accountEntry\('Sign in to view your attempts','attempts'\)/)
})

test("direct /uni/connect without request shows safe fallback; no account identity is disclosed",async()=>{
 const f=fixture();f.changeUser(A)
 const response=await f.route.approvePage(f.req(HUB+"/uni/connect"))
 assert.equal(response.status,400);assert.match(response.body,/Verify email in UniBix/)
 assert(!response.body.includes(A.email));assert.equal(f.rows.size,0);assert.equal(f.generated,0)
})
test("two tabs cannot mix different source confirmation cookies",async()=>{
 const f=fixture(),one=await f.begin(),two=await f.begin();f.changeUser(A)
 const a=await f.route.approvePage(f.req(one.url)),b=await f.route.approvePage(f.req(two.url))
 const latest=f.getCookie(b,consentName)
 const oldPost=await f.route.approve(f.req(HUB+"/uni/connect","POST",HUB,{request:one.state},{[consentName]:latest}))
 assert.notEqual(oldPost.status,200);assert.equal(f.generated,0)
 const latestPost=await f.route.approve(f.req(HUB+"/uni/connect","POST",HUB,{request:two.state},{[consentName]:latest}))
 assert.equal(latestPost.status,200);assert(f.value(latestPost,"grant"))
 assert.notEqual(f.getCookie(a,consentName),latest)
})
test("already verified app session stays on existing account route, no transfer or mint",async()=>{
 const f=fixture();f.changeUser(A)
 const r=await f.route.start(f.req(APP+ROOT+"/start","POST",APP,{from:"attempts"}))
 assert.equal(r.status,303);assert.equal(r.headers.Location,APP+"/uni/account?from=attempts")
 assert.equal(f.rows.size,0);assert.equal(f.generated,0)
})
test("Auth rate limiting is safe fallback, consumed grant cannot reissue session",async()=>{
 const f=fixture(),s=await f.authorize(await f.begin()),got=await f.receive(s),receipt=f.getCookie(got,receiptName)
 f.rateLimit();const r=await f.final(s,receipt)
 assert.notEqual(r.status,303);assert.match(r.body,/Verify your email instead/)
 assert.equal(f.exchanged,0);assert(!f.getCookie(r,"supabase-session"));assert(!f.getCookie(r,"verified-profile"))
 assert.notEqual((await f.final(s,receipt)).status,303);assert.equal(f.generated,1)
})
test("bridge does not accept legacy signed-profile cookie as Auth proof or copy/rotate source tokens",async()=>{
 const f=fixture(),s=await f.begin();f.changeUser(null)
 const r=await f.route.approvePage(f.req(s.url,"GET",undefined,{},{"tbx_verified_profile":"synthetic-profile-cookie"}))
 assert.match(r.body,/find a verified TobixFUOYE session/);assert.equal(f.generated,0)
 assert(!source.includes(".signOut("));assert(!source.includes(".setSession("));assert(!source.includes("refresh_token"))
})

test("valid legacy destination profile A cannot be overwritten by source B or a midflow switch",async()=>{
 const f=fixture(),otherProfile="00000000-0000-4000-8000-000000000004"
 f.profiles.push({id:otherProfile,name:"Other",auth_user_id:B.id,email:B.email})
 f.legacy(otherProfile)
 const s=await f.authorize(await f.begin()),got=await f.receive(s),r=await f.final(s,f.getCookie(got,receiptName))
 assert.equal(r.status,409);assert.equal(f.generated,0);assert(!f.getCookie(r,"verified-profile"))
 const g=fixture();g.legacy(PROFILE.id)
 const z=await g.authorize(await g.begin()),recv=await g.receive(z)
 g.legacy(otherProfile)
 assert.equal((await g.final(z,g.getCookie(recv,receiptName))).status,409);assert.equal(g.generated,0)
})
test("exact same linked legacy profile can proceed only with verified source Auth; unlinked start falls back",async()=>{
 const f=fixture();f.legacy(PROFILE.id)
 const s=await f.authorize(await f.begin()),got=await f.receive(s),r=await f.final(s,f.getCookie(got,receiptName))
 assert.equal(r.status,303);assert.equal(f.getCookie(r,"verified-profile"),PROFILE.id);assert.equal(f.generated,1)
 const g=fixture();g.legacy(PROFILE.id);g.profiles[0].auth_user_id=null
 const res=await g.route.start(g.req(APP+ROOT+"/start","POST",APP,{from:"me"}))
 assert.equal(res.headers.Location,APP+"/uni/account");assert.equal(g.rows.size,0);assert.equal(g.generated,0)
})
test("legacy destination disappeared following consent cannot be overwritten",async()=>{
 const f=fixture();f.legacy(PROFILE.id)
 const s=await f.authorize(await f.begin()),got=await f.receive(s);f.legacy(null)
 assert.equal((await f.final(s,f.getCookie(got,receiptName))).status,409);assert.equal(f.generated,0)
})
test("durable rate gate rejects excessive requests with 429 before a handoff is created",async()=>{
 const f=fixture();f.startLimit()
 const r=await f.route.start(f.req(APP+ROOT+"/start","POST",APP,{from:"me"}))
 assert.equal(r.status,429);assert.equal(r.headers["Retry-After"],"60");assert.equal(f.rows.size,0);assert.equal(f.generated,0)
})
test("banned/deleted/unverified canonical user fails closed before mint",async()=>{
 for(const mutation of [{banned_until:"2099-01-01T00:00:00Z"},{deleted_at:"2026-12-24T00:00:00Z"},{email_confirmed_at:undefined}]){
  const f=fixture(),s=await f.authorize(await f.begin()),got=await f.receive(s)
  f.users.set(A.id,{...A,...mutation})
  const r=await f.final(s,f.getCookie(got,receiptName))
  assert.notEqual(r.status,303);assert.equal(f.generated,0);assert(!f.getCookie(r,"verified-profile"))
 }
})

test("in-memory prefilter stops repeated starts before expensive Auth lookup",async()=>{
 const f=fixture();for(let i=0;i<12;i++){
  const r=await f.route.start(f.req(APP+ROOT+"/start","POST",APP,{from:"me"}))
  assert.equal(r.status,303)
 }
 const before=f.authReads
 const limited=await f.route.start(f.req(APP+ROOT+"/start","POST",APP,{from:"me"}))
 assert.equal(limited.status,429);assert.equal(f.authReads,before)
})
