import {createServiceClient} from "@/lib/supabase/service"
import {aiNotificationNativeAccess} from "@/lib/unibix/ai-notification-access"
export const runtime="nodejs"
export const dynamic="force-dynamic"
export async function POST(request:Request) {
  try { return await aiNotificationNativeAccess(createServiceClient(),request) }
  catch { return Response.json({error:"Unavailable."},{status:503,headers:{"Cache-Control":"private, no-store"}}) }
}
