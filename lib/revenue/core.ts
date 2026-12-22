import "server-only"
import {createServiceClient} from "@/lib/supabase/service"
import {createClient} from "@/lib/supabase/server"
import {cache} from "react"

export const previewOnly=()=>process.env.UNIBIX_FREE_PREVIEW==="1"
export const ready=()=>!previewOnly()&&process.env.UNIBIX_CENTRE_ENABLED==="1"
export const visible=()=>previewOnly()||ready()
export const policy=cache(async()=>{
 if(!ready())return null
 const {data,error}=await createServiceClient().from("plus_policy").select("*").eq("id",1).single()
 if(error||!data)throw Error("Policy unavailable")
 return data
})
export async function sessionOK(user:string,token:string,device:string){
 if(!ready()||!(await policy())?.single_login)return true
 // Auth has already verified this exact token. Never take the session from a request body.
 try {
  const sid=JSON.parse(Buffer.from(token.split(".")[1],"base64url").toString()).session_id
  if(!sid)return false
  const {data,error}=await createServiceClient().rpc("plus_session_ok",{p_user:user,p_session:sid,p_device:device})
  return !error&&data===true
 }catch{return false}
}
export const student=cache(async()=>{
 const auth=await createClient()
 const {data:{session}}=await auth.auth.getSession()
 if(!session)return null
 const {data:{user},error}=await auth.auth.getUser(session.access_token)
 if(error||!user?.email_confirmed_at||!user.email||user.is_anonymous)return null
 if(!await sessionOK(user.id,session.access_token,"Browser"))return null
 return {userId:user.id,email:user.email.toLowerCase()}
})
export async function allowance(uid:string){
 const {data,error}=await createServiceClient().rpc("plus_access",{p_user:uid})
 if(error||!data)throw Error("Access unavailable")
 return data
}
export async function chapters(uid?:string){
 const p=await policy()
 if(!p?.sales)return null
 if(uid)return (await allowance(uid)).chapters as number|null
 return typeof p.basic_chapters==="number"&&Number.isInteger(p.basic_chapters)&&p.basic_chapters>=1&&p.basic_chapters<=100?p.basic_chapters:2
}
