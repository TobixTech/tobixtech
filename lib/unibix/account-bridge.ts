import "server-only"
import {createHash,createHmac,randomBytes} from "node:crypto"
import {NextRequest,NextResponse} from "next/server"
import {createServerClient} from "@supabase/ssr"
import {createClient} from "@/lib/supabase/server"
import {createServiceClient} from "@/lib/supabase/service"
import {profileCookie,verifiedOwner} from "@/lib/exam-shares"

const APP="https://app.unibix.com.ng", HUB="https://tobixfuoye.com.ng"
const ROOT="/api/unibix/account-bridge", SOURCE="/uni/connect"
const TABLE="unibix_web_account_handoffs"
const START="__Host-ubx_sso_start", CONSENT="__Host-ubx_sso_consent", RECEIPT="__Host-ubx_sso_receipt"
const shortLife=5*60
const token=()=>randomBytes(32).toString("base64url")
const digest=(s:string)=>createHash("sha256").update(s).digest("hex")
const valid=(s:unknown):s is string=>typeof s==="string"&&/^[A-Za-z0-9_-]{43}$/.test(s)
const now=()=>new Date().toISOString()
function rateKey(req:Request){
 // Cloudflare sets this header at ingress; do not trust arbitrary X-Forwarded-For.
 // A missing/malformed value shares one conservative bucket. Store only key HMAC.
 const ip=req.headers.get("cf-connecting-ip")||""
 const secret=process.env.SUPABASE_SERVICE_ROLE_KEY
 if(!secret)throw Error("rate configuration")
 return createHmac("sha256",secret).update("unibix-web-bridge-rate:"+(/^[a-f0-9:.]{1,45}$/i.test(ip)?ip:"unknown")).digest("hex")
}
const localRate=new Map<string,{bucket:number;count:number}>()
function localAllowed(key:string){
 const bucket=Math.floor(Date.now()/60000),old=localRate.get(key)
 if(old&&old.bucket===bucket){if(old.count>=12)return false;old.count++;return true}
 if(localRate.size>=2048){for(const [k,v] of localRate){if(v.bucket!==bucket)localRate.delete(k);if(localRate.size<2048)break}}
 if(localRate.size>=2048)localRate.delete(localRate.keys().next().value!)
 localRate.set(key,{bucket,count:1});return true
}
function limited(dest:unknown){
 const res=errorPage("Too many connection attempts. Wait a minute or verify your email in UniBix.",dest,true,429)
 res.headers.set("Retry-After","60")
 return res
}
const esc=(s:unknown)=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";")
const view=(s:unknown)=>s==="attempts"?"attempts":"me"
const account=(v:unknown="me")=>APP+"/uni/account"+(view(v)==="attempts"?"?from=attempts":"")
const dashboard=(v:unknown)=>APP+"/#"+view(v)
const origin=(req:Request)=>new URL(req.url).origin
const same=(req:Request,expected:string)=>origin(req)===expected&&req.headers.get("origin")===expected
const cross=(req:Request)=>origin(req)===APP&&req.headers.get("origin")===HUB
const headers=(nonce?:string)=>({
  "Cache-Control":"private, no-store, max-age=0","Pragma":"no-cache",
  "Referrer-Policy":"strict-origin","X-Frame-Options":"DENY","X-Content-Type-Options":"nosniff",
  "X-Robots-Tag":"noindex, nofollow",
  "Content-Security-Policy":"default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action "+APP+" "+HUB+"; style-src 'unsafe-inline'; script-src "+(nonce?"'nonce-"+nonce+"'":"'none'")
})
function redirect(url:string){return NextResponse.redirect(url,{status:303,headers:headers()})}
function cookie(res:NextResponse,name:string,value:string,site:"lax"|"none"="lax",maxAge=shortLife){
  res.cookies.set(name,value,{httpOnly:true,secure:true,sameSite:site,path:"/",maxAge})
}
function clear(res:NextResponse){cookie(res,START,"","none",0);cookie(res,RECEIPT,"","lax",0);return res}
function errorPage(message:string,v:unknown="me",clearApp=false,status=400){
  const res=page("Continue to UniBix",'<p>'+esc(message)+'</p><a class="primary" href="'+account(v)+'">Verify email in UniBix</a><a class="secondary" href="'+dashboard(v)+'">Back to UniBix</a>',status)
  return clearApp?clear(res):res
}
function page(title:string,body:string,status=200,nonce?:string){
 return new NextResponse('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>body{margin:0;background:#091a24;color:#eaf8fc;font:16px system-ui;min-height:100dvh;display:grid;place-items:center;padding:20px;box-sizing:border-box}main{box-sizing:border-box;width:min(100%,430px);padding:28px;border:1px solid #29434f;border-radius:24px;background:#112c38}h1{font-size:26px;line-height:1.15;margin:20px 0 12px}p{color:#bed0d8;line-height:1.55;overflow-wrap:anywhere}small{color:#65d9e5;font-weight:700;letter-spacing:.08em;text-transform:uppercase}.primary,.secondary{display:block;box-sizing:border-box;width:100%;padding:14px 16px;min-height:48px;border-radius:14px;text-align:center;font:600 16px system-ui;text-decoration:none;cursor:pointer;border:0;margin-top:12px}.primary{background:#55d6e5;color:#08222a}.secondary{background:transparent;color:#96e6ee;border:1px solid #375663}.identity{border:1px solid #375663;padding:14px;border-radius:14px;margin:18px 0}.identity strong{display:block;overflow-wrap:anywhere}.identity p{margin:6px 0}</style></head><body><main><small>TobixFUOYE · UniBix</small><h1>'+esc(title)+'</h1>'+body+'</main></body></html>',{status,headers:{...headers(nonce),"Content-Type":"text/html; charset=utf-8"}})
}
function autoPost(action:string,fields:Record<string,string>,title:string){
  const nonce=token()
  const hidden=Object.entries(fields).map(([k,v])=>'<input type="hidden" name="'+esc(k)+'" value="'+esc(v)+'">').join("")
  return page(title,'<p>Securely finishing your sign-in. No email code is needed.</p><form id="continue" method="post" action="'+action+'">'+hidden+'<button class="primary" type="submit">Continue to UniBix</button></form><script nonce="'+nonce+'">document.getElementById("continue").submit()</script>',200,nonce)
}
function pair(raw:string|undefined):[string,string]|null{
  const p=raw?.split(".")
  return p?.length===2&&valid(p[0])&&valid(p[1])?[p[0],p[1]]:null
}
function readStart(req:NextRequest){return pair(req.cookies.get(START)?.value)}
async function form(req:Request){
  if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/x-www-form-urlencoded"))throw Error("form")
  const size=Number(req.headers.get("content-length")||0)
  if(!Number.isFinite(size)||size>2048)throw Error("form")
  // Avoid parsing an unbounded body even if Content-Length is missing.
  if(!req.body)throw Error("form")
  const reader=req.body.getReader(),decoder=new TextDecoder();let body="",count=0
  try{for(;;){const {done,value}=await reader.read();if(done)break;count+=value.byteLength;if(count>2048){await reader.cancel();throw Error("form")}body+=decoder.decode(value,{stream:true})}body+=decoder.decode()}finally{reader.releaseLock()}
  return new URLSearchParams(body)
}
type Identity={id:string;email:string}
function verified(u:{id:string;email?:string;email_confirmed_at?:string;is_anonymous?:boolean;banned_until?:string|null;deleted_at?:string|null}|null|undefined):Identity|null{
 const email=u?.email?.trim().toLowerCase()
 const banned=u?.banned_until&&( !Number.isFinite(Date.parse(u.banned_until))||Date.parse(u.banned_until)>Date.now())
 return u&&!u.is_anonymous&&!u.deleted_at&&!banned&&u.email_confirmed_at&&email?{id:u.id,email}:null
}
async function owned(db:ReturnType<typeof createServiceClient>,u:Identity){
  const {data,error}=await db.from("user_profiles").select("id,name").eq("auth_user_id",u.id).eq("email",u.email).maybeSingle()
  if(error)throw Error("profile")
  return data as {id:string;name:string|null}|null
}
async function lookup(db:ReturnType<typeof createServiceClient>,state:string){
 const {data,error}=await db.from(TABLE).select("request_hash,verifier_hash,return_view,expires_at,consent_hash,auth_user_id,profile_id,destination_profile_id,authorization_hash").eq("request_hash",digest(state)).gt("expires_at",now()).maybeSingle()
 if(error)throw Error("handoff")
 return data
}
const denied=()=>new NextResponse(null,{status:403,headers:headers()})

export async function start(req:NextRequest){
 if(!same(req,APP))return denied()
 let dest="me"
 try{
  dest=view((await form(req)).get("from"))
  const key=rateKey(req)
  if(!localAllowed(key))return limited(dest)
  const auth=await createClient()
  const {data:{user},error}=await auth.auth.getUser()
  // An already signed-in app account must never be replaced silently.
  if(verified(user)||user||error&&error.name!=="AuthSessionMissingError")return redirect(account(dest))
  const db=createServiceClient()
  // A legacy signed profile is not an Auth credential, but may be an existing
  // destination identity. Preserve it and refuse to overwrite a different one.
  const legacy=await verifiedOwner()
  if(legacy){
   const {data,error}=await db.from("user_profiles").select("id,auth_user_id").eq("id",legacy).maybeSingle()
   if(error||!data?.auth_user_id)return redirect(account(dest))
  }
  const previous=readStart(req)
  const state=token(),verifier=token()
  const {data:started,error:write}=await db.rpc("unibix_web_handoff_start",{
   p_request_hash:digest(state),p_verifier_hash:digest(verifier),p_return_view:dest,p_rate_key:key,
   p_destination_profile_id:legacy,p_previous_request:previous?digest(previous[0]):null,
   p_previous_verifier:previous?digest(previous[1]):null
  })
  if(started==="rate_limited")return limited(dest)
  if(write||started!=="ok")throw Error("start")
  // Only the random non-authorizing correlation identifier is in the URL.
  const res=redirect(HUB+SOURCE+"?request="+encodeURIComponent(state))
  // This short-lived, host-only cookie is needed on the top-level cross-origin form POST.
  // A separate same-origin POST performs session issuance.
  cookie(res,START,state+"."+verifier,"none")
  cookie(res,RECEIPT,"","lax",0)
  return res
 }catch{return errorPage("We couldn't start the secure connection. You can still verify your email.",dest,true,503)}
}
export async function approvePage(req:NextRequest){
 if(origin(req)!==HUB)return denied()
 const state=new URL(req.url).searchParams.get("request")
 if(!valid(state))return errorPage("This connection request is invalid or has expired.")
 try{
  const db=createServiceClient(),row=await lookup(db,state)
  if(!row||row.authorization_hash)return errorPage("This connection request is expired or already used.",row?.return_view)
  const auth=await createClient(),{data:{user},error}=await auth.auth.getUser(),u=!error&&verified(user)
  if(!u)return errorPage("We couldn't find a verified TobixFUOYE session in this browser. Verify your email in UniBix to continue.",row.return_view)
  const profile=await owned(db,u)
  if(!profile)return errorPage("Your verified campus profile is not linked yet. Verify your email in UniBix to complete setup.",row.return_view)
  const consent=token()
  const {data,error:write}=await db.from(TABLE).update({consent_hash:digest(consent),auth_user_id:u.id,profile_id:profile.id}).eq("request_hash",digest(state)).is("authorization_hash",null).gt("expires_at",now()).select("request_hash").maybeSingle()
  if(write||!data)throw Error("consent")
  const res=page("Connect your campus account",'<p>Use the account already signed into TobixFUOYE to continue to UniBix. Your existing account, synced CBT history and Plus access stay connected to this same account.</p><div class="identity"><strong>'+esc(profile.name||"Verified student")+'</strong><p>'+esc(u.email)+'</p></div><form method="post" action="'+HUB+SOURCE+'"><input type="hidden" name="request" value="'+state+'"><button class="primary" type="submit">Continue as '+esc(profile.name||"this account")+'</button></form><a class="secondary" href="'+account(row.return_view)+'">Use another account or verify email</a>')
  cookie(res,CONSENT,consent)
  return res
 }catch{return errorPage("The connection is temporarily unavailable. Verify your email in UniBix to continue.","me",false,503)}
}
export async function approve(req:NextRequest){
 if(!same(req,HUB))return denied()
 let dest="me"
 try{
  const state=(await form(req)).get("request"),consent=req.cookies.get(CONSENT)?.value
  if(!valid(state)||!valid(consent))return errorPage("Start a fresh connection to continue.")
  const db=createServiceClient(),row=await lookup(db,state)
  if(!row)return errorPage("This connection request has expired.")
  dest=view(row.return_view)
  const auth=await createClient(),{data:{user},error}=await auth.auth.getUser(),u=!error&&verified(user)
  if(!u||u.id!==row.auth_user_id||row.consent_hash!==digest(consent)||row.authorization_hash)return errorPage("Your account or connection changed. Restart or verify your email.",dest)
  const profile=await owned(db,u)
  if(!profile||profile.id!==row.profile_id)return errorPage("Your campus account changed. Verify your email to continue.",dest)
  const grant=token()
  const {data,error:write}=await db.from(TABLE).update({authorization_hash:digest(grant),approved_at:now()}).eq("request_hash",digest(state)).eq("consent_hash",digest(consent)).eq("auth_user_id",u.id).eq("profile_id",profile.id).is("authorization_hash",null).gt("expires_at",now()).select("request_hash").maybeSingle()
  if(write||!data)return errorPage("This connection has expired or has already been used.",dest)
  // The one-use grant is posted, never placed in a URL or referrer.
  const res=autoPost(APP+ROOT+"/receive",{request:state,grant},"Opening UniBix")
  cookie(res,CONSENT,"","lax",0)
  return res
 }catch{return errorPage("The connection could not finish. Verify your email in UniBix.",dest,false,503)}
}
export async function receive(req:NextRequest){
 if(!cross(req))return denied()
 try{
  const values=await form(req),state=values.get("request"),grant=values.get("grant"),start=readStart(req)
  if(!start||!valid(state)||!valid(grant)||state!==start[0])return errorPage("This browser couldn't receive the connection. Verify your email in UniBix instead.","me",true)
  const db=createServiceClient(),row=await lookup(db,state)
  if(!row||row.verifier_hash!==digest(start[1])||row.authorization_hash!==digest(grant))return errorPage("This connection is expired or does not match this browser.",row?.return_view,true)
  // Put the code only in a short-lived first-party HttpOnly cookie; do not sign in
  // on a cross-site POST, where existing Lax account cookies might be absent.
  const res=redirect(APP+ROOT+"/finish")
  cookie(res,RECEIPT,state+"."+grant)
  return res
 }catch{return errorPage("The connection could not finish. Verify your email in UniBix.","me",true,503)}
}
export function finishPage(req:NextRequest){
 if(origin(req)!==APP)return denied()
 if(!readStart(req)||!pair(req.cookies.get(RECEIPT)?.value))return errorPage("This browser couldn't finish the connection. Verify your email in UniBix.","me",true)
 return autoPost(APP+ROOT+"/finish",{},"Finishing your sign-in")
}
export async function finish(req:NextRequest){
 if(!same(req,APP))return denied()
 let dest="me"
 try{
  const start=readStart(req),receipt=pair(req.cookies.get(RECEIPT)?.value)
  if(!start||!receipt||start[0]!==receipt[0])return errorPage("This connection does not match your browser.",dest,true)
  const db=createServiceClient(),row=await lookup(db,start[0])
  if(!row||row.verifier_hash!==digest(start[1])||row.authorization_hash!==digest(receipt[1])||!row.auth_user_id||!row.profile_id)return errorPage("This connection has expired or has already been used.",row?.return_view,true)
  dest=view(row.return_view)
  const auth=await createClient(),{data:{user:existing},error:existingError}=await auth.auth.getUser()
  const signedIn=verified(existing),legacy=await verifiedOwner()
  const legacyConflict=(legacy&&legacy!==row.profile_id)||(row.destination_profile_id&&(row.destination_profile_id!==row.profile_id||legacy!==row.destination_profile_id))
  if(legacyConflict||existing&&(!signedIn||signedIn.id!==row.auth_user_id)||existingError&&existingError.name!=="AuthSessionMissingError")
    return clear(page("Account already in use",'<p>Another session is open in UniBix. Sign out there first if you want to connect a different campus account.</p><a class="primary" href="'+dashboard(dest)+'">Back to UniBix</a>',409))
  // Atomic DELETE with all proofs; exactly one caller can consume this authorization.
  const {data:grant,error:consume}=await db.from(TABLE).delete().eq("request_hash",digest(start[0])).eq("verifier_hash",digest(start[1])).eq("authorization_hash",digest(receipt[1])).eq("auth_user_id",row.auth_user_id).eq("profile_id",row.profile_id).gt("expires_at",now()).select("auth_user_id,profile_id").maybeSingle()
  if(consume||!grant)return errorPage("This connection has expired or has already been used.",dest,true)
  const {data:{user:current},error:currentError}=await db.auth.admin.getUserById(grant.auth_user_id),u=!currentError&&verified(current)
  if(!u||u.id!==grant.auth_user_id)return errorPage("Your campus account is no longer available. Verify your email.",dest,true)
  const profile=await owned(db,u)
  if(!profile||profile.id!==grant.profile_id)return errorPage("Your campus profile changed. Verify your email or contact support.",dest,true)
  const res=redirect(dashboard(dest))
  if(!signedIn){
   // Do not copy or rotate a source refresh token. Supabase issues a new session for
   // the already-verified canonical UID. Email is only an Auth API argument;
   // both the generated link and the verified session must match the exact UID.
   const {data:link,error:linkError}=await db.auth.admin.generateLink({type:"magiclink",email:u.email})
   if(linkError||link.user?.id!==u.id||!link.properties?.hashed_token)return errorPage("Your campus account could not be confirmed. Verify your email instead.",dest,true)
   // Buffer cookie mutations: a failed or mismatched exchange must never replace
   // the app's account. No Auth link, hash or session is returned to the browser.
   const buffered:(()=>void)[]=[]
   const exchange=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{
    cookies:{getAll:()=>req.cookies.getAll(),setAll(items){for(const {name,value,options} of items)buffered.push(()=>{res.cookies.set(name,value,options)})}}
   })
   const {data:session,error:exchangeError}=await exchange.auth.verifyOtp({token_hash:link.properties.hashed_token,type:"email"})
   if(exchangeError||!session.session||verified(session.user)?.id!==u.id||session.session.user.id!==u.id||!buffered.length)
    return errorPage("Your campus sign-in could not be confirmed. Verify your email instead.",dest,true)
   for(const write of buffered)write()
  }
  // Existing classic exam endpoints use the exact owned profile cookie. Never
  // adopt, create or change a profile based on the email address.
  const signed=profileCookie(profile.id)
  res.cookies.set(signed.name,signed.value,signed.options)
  return clear(res)
 }catch{return errorPage("The connection could not finish. Verify your email in UniBix.",dest,true,503)}
}
