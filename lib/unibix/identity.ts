import "server-only"
import { AsyncLocalStorage } from "node:async_hooks"
import { createClient } from "@supabase/supabase-js"

export const officialSchool = "Federal University Oye-Ekiti (FUOYE)"
export const uidPattern=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
export const authOrigin="https://hvilzrdcdcgtbxkkbjag.supabase.co"
export type MobileIdentity={userId:string;email:string}
type CanonicalStudent={id:string;email:string;name:string|null}
const classicContext = new AsyncLocalStorage<CanonicalStudent>()
export function mobileClassicStudent(){return classicContext.getStore()}
// Only set by the official API after real Auth verification and owned profile lookup.
export function withMobileClassicStudent<T>(profile:CanonicalStudent,job:()=>T){return classicContext.run(profile,job)}

export async function mobileIdentity(request:Request):Promise<MobileIdentity|null>{
  const match=/^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(request.headers.get("authorization")??"")
  if(!match||match[1].length>9000)return null
  // This website deployment must be pointed at the same exact Auth project as the APK.
  const envUrl=process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/,"")
  const serviceUrl=(process.env.SUPABASE_URL??envUrl)?.replace(/\/$/,"")
  if(envUrl!==authOrigin||serviceUrl!==authOrigin)throw new Error("Unexpected school project")
  const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if(!key)throw new Error("Missing public key")
  const auth=createClient(authOrigin,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  const {data:{user},error}=await auth.auth.getUser(match[1])
  if(user&&!error&&process.env.UNIBIX_CENTRE_ENABLED==="1"&&
    !await (await import("@/lib/revenue/core")).sessionOK(user.id,match[1],"UniBix app"))return null
  const email=user?.email?.trim().toLowerCase()
  return error||!user||user.is_anonymous||!user.email_confirmed_at||!email||email.length>254||!uidPattern.test(user.id)
    ?null:{userId:user.id,email}
}
