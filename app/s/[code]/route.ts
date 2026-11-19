import {NextRequest,NextResponse} from "next/server"
import {createServiceClient} from "@/lib/supabase/service"
import {CODE,BASE,examPublished,hmac,visitorToken} from "@/lib/exam-shares"

export const dynamic="force-dynamic"
export async function GET(_request:NextRequest,{params}:{params:Promise<{code:string}>}){
  const {code}=await params
  if(!CODE.test(code))return NextResponse.redirect(`${BASE}/exam-practice`,302)
  const db=createServiceClient()
  const {data:link,error}=await db.from("exam_share_links").select("id,exam_id").eq("code",code).maybeSingle()
  if(error||!link||!(await examPublished(link.exam_id)))return NextResponse.redirect(`${BASE}/exam-practice`,302)
  const visitor=await visitorToken()
  const {error:visitError}=await db.from("exam_share_visits").insert({link_id:link.id,visitor_hash:hmac(visitor.token)})
  if(visitError&&visitError.code!=="23505")console.error("[exam-share] visit not recorded",visitError.code)
  const response=NextResponse.redirect(`${BASE}/exam-practice/exams/${link.exam_id}`,302)
  response.headers.set("Cache-Control","no-store")
  if(visitor.created)response.cookies.set("tbx_share_visitor",visitor.token,{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:60*60*24*365})
  // First-touch attribution, so existing referral owners do not get overwritten.
  if(!_request.cookies.get("tbx_exam_ref"))response.cookies.set("tbx_exam_ref",code,{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:60*60*24*30})
  return response
}
