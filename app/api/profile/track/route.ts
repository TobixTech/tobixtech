import { NextResponse } from "next/server"
import {applyNewProfileReferral,profileCookie} from "@/lib/exam-shares"
import {createClient} from "@/lib/supabase/server"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"

function getAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

export async function POST(request: Request) {
  try {
    const auth=await createClient()
    const {data:{user},error:authError}=await auth.auth.getUser()
    if(authError||!user?.email||!user.email_confirmed_at)return NextResponse.json({error:"Verify your email first"},{status:401})
    const body = await request.json()
    const deviceId = typeof body.deviceId === "string" ? body.deviceId.trim().slice(0, 160) : ""
    const email = typeof body.email === "string" && body.email.includes("@") ? body.email.trim().toLowerCase().slice(0, 254) : null
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : null
    if (!email||email!==user.email.toLowerCase()) return NextResponse.json({ error: "Email does not match verified session" }, { status: 403 })
    if (!deviceId || !/^tbx-[a-z0-9-]+$/i.test(deviceId)) {
      return NextResponse.json({ error: "Invalid device id" }, { status: 400 })
    }

    const supabase = getAdminClient()
    const now = new Date().toISOString()
    let { data: existing, error: lookupError } = await supabase
      .from("user_profiles")
      .select("id, auth_user_id, page_views, ai_conversations")
      .eq("device_fingerprint", deviceId)
      .eq("email", email)
      .maybeSingle()
    if (lookupError) {
      console.error("[profile/track] failed to look up device profile", lookupError)
      return NextResponse.json({ error: "Could not load profile" }, { status: 500 })
    }
    if (!existing) {
      const emailLookup = await supabase
        .from("user_profiles")
        .select("id, page_views, ai_conversations")
        .eq("email", email)
        .maybeSingle()
      existing = emailLookup.data
      lookupError = emailLookup.error
      if (lookupError) {
        console.error("[profile/track] failed to look up email profile", lookupError)
        return NextResponse.json({ error: "Could not load profile" }, { status: 500 })
      }
    }

    if (existing) {
      if(existing.auth_user_id&&existing.auth_user_id!==user.id)return NextResponse.json({error:"Profile ownership mismatch"},{status:403})
      const { error: updateError } = await supabase
        .from("user_profiles")
        .update({
          auth_user_id:user.id,
          last_seen_at: now,
          page_views: (existing.page_views || 0) + 1,
          updated_at: now,
          device_fingerprint: deviceId,
          ...(name ? { name } : {}),
        })
        .eq("id", existing.id)
      if (updateError) {
        console.error("[profile/track] failed to update profile", updateError)
        return NextResponse.json({ error: "Could not update profile" }, { status: 500 })
      }
      const response=NextResponse.json({ profileId: existing.id, pageViews: (existing.page_views || 0) + 1, created: false })
      const signed=profileCookie(existing.id);response.cookies.set(signed.name,signed.value,signed.options)
      return response
    }

    const { data: created, error } = await supabase
      .from("user_profiles")
      .insert({
        device_fingerprint: deviceId,
        auth_user_id:user.id,
        email,
        name,
        first_seen_at: now,
        last_seen_at: now,
        email_source: "ai_chat",
        page_views: 1,
        ai_conversations: 0,
        engagement_score: 0,
        metadata: { source: "ai_chat_modal" },
      })
      .select("id")
      .single()

    if (error) return NextResponse.json({ error: "Could not save profile" }, { status: 500 })
    await applyNewProfileReferral(created.id)
    const response=NextResponse.json({ profileId: created.id, created: true })
    const signed=profileCookie(created.id);response.cookies.set(signed.name,signed.value,signed.options)
    return response
  } catch {
    return NextResponse.json({ error: "Invalid tracking request" }, { status: 400 })
  }
}
