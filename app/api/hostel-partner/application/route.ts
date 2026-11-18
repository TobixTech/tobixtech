import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { NextRequest } from "next/server"

export async function GET(req: NextRequest) {
  const id = new URL(req.url).searchParams.get("id")
  if (!id) return Response.json({ error: "Missing id" }, { status: 400 })

  const supabase = await createClient()

  const [{ data: application, error }, { data: messages }] = await Promise.all([
    supabase.from("hostel_applications").select("*").eq("id", id).maybeSingle(),
    supabase.from("partner_messages").select("*").eq("application_id", id).order("created_at", { ascending: true }),
  ])

  if (error || !application) {
    return Response.json({ error: "Not found" }, { status: 404 })
  }

  return Response.json({ application, messages: messages ?? [] })
}

export async function PATCH(req: NextRequest) {
  const body = await req.json()
  const { id, image_urls, video_url, partner_token } = body
  const auth = await createClient()
  const { data: { user } } = await auth.auth.getUser()
  const { hasTrustedAdminRole } = await import("@/lib/admin-role")
  if (!id) return Response.json({ error: "Missing id" }, { status: 400 })

  const supabase = createServiceClient()

  const { data: current } = await supabase.from("hostel_applications").select("partner_token").eq("id",id).maybeSingle()
  if (!current || (!hasTrustedAdminRole(user) && (!partner_token || partner_token !== current.partner_token)))
    return Response.json({ error: "Unauthorized partner media update" }, { status: 403 })

  const updates: Record<string, unknown> = {}
  if (image_urls !== undefined) updates.image_urls = image_urls
  if (video_url !== undefined) updates.video_url = video_url

  const { error } = await supabase
    .from("hostel_applications")
    .update(updates)
    .eq("id", id)

  if (error) return Response.json({ error: error.message }, { status: 500 })

  // Also sync to linked accommodation if it exists
  const { data: app } = await supabase
    .from("hostel_applications")
    .select("accommodation_id")
    .eq("id", id)
    .maybeSingle()

  if (app?.accommodation_id) {
    const accomUpdate: Record<string, unknown> = {}
    if (image_urls !== undefined) {
      accomUpdate.image_urls = image_urls
      accomUpdate.image_url = image_urls[0] ?? null
    }
    if (video_url !== undefined) accomUpdate.video_url = video_url
    if (Object.keys(accomUpdate).length > 0) {
      const { error: accommodationError } = await supabase.from("accommodations").update(accomUpdate).eq("id", app.accommodation_id)
      if (accommodationError) return Response.json({ error: `Media saved, but accommodation sync failed: ${accommodationError.message}` }, { status: 500 })
    }
  }

  return Response.json({ success: true, image_urls: image_urls ?? null, video_url: video_url ?? null })
}
