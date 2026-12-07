import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { getBuild, releaseFor, publicOrigin } from "@/lib/unibix/release-model"
import { makeUpload, readState, readTicket, ReleaseFailure, saveState, sealUpload } from "@/lib/unibix/release-storage"

export const runtime="nodejs"
export const dynamic="force-dynamic"
export const maxDuration=180
const response=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
const failure=(error:unknown)=>error instanceof ReleaseFailure?response({error:error.message},error.status):response({error:"Android release service is unavailable."},503)
async function admin(){
 const sb=await createClient()
 const {data:{user},error}=await sb.auth.getUser()
 return !error&&user&&!user.is_anonymous&&hasTrustedAdminRole(user)?user:null
}
const enabled=()=>process.env.UNIBIX_RELEASE_MANAGEMENT==="1"

export async function GET(){
 if(!await admin())return response({error:"Forbidden."},403)
 if(!enabled())return response({enabled:false,state:null})
 try{return response({enabled:true,state:(await readState()).state})}catch(error){return failure(error)}
}
export async function POST(req:Request){
 const origin=req.headers.get("origin")
 if(req.headers.get("sec-fetch-site")==="cross-site"||(origin!==publicOrigin&&origin!==new URL(req.url).origin))return response({error:"Forbidden."},403)
 const owner=await admin()
 if(!owner)return response({error:"Forbidden."},403)
 if(!enabled())return response({error:"Android release tools are not enabled."},503)
 let p:Record<string,unknown>
 try{
  if(Number(req.headers.get("content-length"))>8192)return response({error:"Invalid release request."},400)
  const raw=await req.text()
  if(raw.length>8192)return response({error:"Invalid release request."},400)
  p=JSON.parse(raw)
  if(!p||typeof p!=="object"||Array.isArray(p))return response({error:"Invalid release request."},400)
 }catch{return response({error:"Invalid release request."},400)}
 try{
  const {state,etag}=await readState(true)
  const newer=(build:number)=>!state||build>state.current.build
  if(p.action==="stage"){
   const b=getBuild(p.build)
   if(!b)return response({error:"Invalid APK, version, build number, or update policy."},400)
   if(!newer(b.build))return response({error:"The new Android build number must be higher than the current build."},409)
   return response(makeUpload(b,owner.id))
  }
  if(p.action==="publish"){
   if(p.attest!==true)return response({error:"Verify the release signature and confirm public publishing first."},400)
   const t=readTicket(p.ticket,owner.id)
   if(!t)return response({error:"Upload approval expired. Stage the APK again."},400)
   if(!newer(t.b.build))return response({error:"The new Android build number must be higher than the current build."},409)
   await sealUpload(t)
   const current=releaseFor(t.b)
   await saveState({current,history:state?[state.current,...state.history].slice(0,8):[],paused:false},etag)
   return response({release:current},201)
  }
  if(p.action==="set-paused"&&typeof p.paused==="boolean"&&state){
   await saveState({...state,paused:p.paused},etag)
   return response({paused:p.paused})
  }
  return response({error:"Unknown release action."},400)
 }catch(error){return failure(error)}
}
