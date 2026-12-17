import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

export async function POST(req: Request) {
  const reply = (status:number) => new Response(null,{status,headers:{"Cache-Control":"no-store"}})
  if(req.headers.get("origin")!==new URL(req.url).origin ||
     req.headers.get("content-type")!=="application/json") return reply(403)
  try {
    const session=await createClient()
    const {data:{user},error}=await session.auth.getUser()
    if(error || !user || !(user.app_metadata?.role==="admin" || user.app_metadata?.is_admin===true)) return reply(403)
    const {candidate}=await req.json()
    if(typeof candidate!=="string" || !/^(AQ\.|AIza)[a-zA-Z0-9_.-]{30,500}$/.test(candidate))return reply(400)
    const db=createServiceClient()
    const saved=await db.rpc("cbt_save_gemini",{candidate})
    return reply(!saved.error && saved.data===true?204:503)
  } catch {return reply(503)}
}
