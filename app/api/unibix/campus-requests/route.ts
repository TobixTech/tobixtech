import { createServiceClient } from "@/lib/supabase/service"
import { createHmac } from "node:crypto"

const origin = "https://unibix.com.ng"
const states = new Set("Abia|Adamawa|Akwa Ibom|Anambra|Bauchi|Bayelsa|Benue|Borno|Cross River|Delta|Ebonyi|Edo|Ekiti|Enugu|FCT|Gombe|Imo|Jigawa|Kaduna|Kano|Katsina|Kebbi|Kogi|Kwara|Lagos|Nasarawa|Niger|Ogun|Ondo|Osun|Oyo|Plateau|Rivers|Sokoto|Taraba|Yobe|Zamfara".split("|"))
const headers = {"Access-Control-Allow-Origin":origin,"Cache-Control":"no-store"}
function reply(status:number) {
  return Response.json({accepted:status===200},{headers,status})
}
export async function POST(req:Request) {
  if (req.headers.get("origin") !== origin) return reply(403)
  if (req.headers.get("content-type")?.split(";")[0] !== "application/x-www-form-urlencoded") return reply(415)
  if (Number(req.headers.get("content-length")) > 2048) return reply(413)
  const reader=req.body?.getReader()
  if(!reader) return reply(400)
  try {
    const bytes=new Uint8Array(2048)
    let size=0
    while(true){
      const {value,done}=await reader.read()
      if(done) break
      if(size+value.length>bytes.length){void reader.cancel();return reply(413)}
      bytes.set(value,size)
      size+=value.length
    }
    const form=new URLSearchParams(new TextDecoder().decode(bytes.subarray(0,size)))
    const university=(form.get("university")||"").normalize("NFC").trim().replace(/\s+/g," ")
    const state=form.get("state")||""
    const ticket=form.get("ticket")||""
    if(!states.has(state)|| !/^[\p{L}][\p{L}\p{M} .’,&'()0-9-]{2,119}$/u.test(university) ||
      /(?:https?|www)\b|\.(com|ng|org|net)\b|\d{6}/i.test(university) ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(ticket)) return reply(400)
    if(/^(?:tobix)?fuoye$|^federaluniversityoyeekiti(?:fuoye)?$/i.test(university.replace(/[^a-z]/gi,""))) return reply(409)
    const ip=req.headers.get("cf-connecting-ip")
    if(!ip) return reply(503)
    const bucket=createHmac("sha256",process.env.SUPABASE_SERVICE_ROLE_KEY!).update("campus-request:"+ip).digest("hex")
    const {data,error}=await createServiceClient().rpc("request_unibix_campus",{
      p_university:university,p_state:state,p_ticket:ticket,p_bucket:bucket
    })
    return reply(error || typeof data!=="boolean" ? 503 : data ? 200 : 429)
  } catch {return reply(503)}
}
