import { NextResponse } from "next/server"
import {applyNewProfileReferral,profileCookie} from "@/lib/exam-shares"
import {createClient} from "@/lib/supabase/server"
import {ensureEmailPreference} from "@/lib/email-preferences"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"

function adminClient() {
  return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } })
}

export async function POST(request: Request) {
  try {
    const auth=await createClient()
    const {data:{user},error:authError}=await auth.auth.getUser()
    if(authError||!user?.email||!user.email_confirmed_at)return NextResponse.json({error:"Verify your email first"},{status:401})
    const body = await request.json()
    const deviceId = typeof body.deviceId === "string" ? body.deviceId.trim().slice(0, 160) : ""
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : ""
    if (email!==user.email.toLowerCase() || !/^tbx-[a-z0-9-]+$/i.test(deviceId) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Valid device and email are required" }, { status: 400 })

    const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : null
    const whatsapp = typeof body.whatsapp === "string" ? body.whatsapp.trim().slice(0, 40) : null
    const gender = typeof body.gender === "string" ? body.gender.trim().slice(0, 40) : null
    const level = typeof body.level === "string" ? body.level.trim().slice(0, 40) : null
    const faculty = typeof body.faculty === "string" ? body.faculty.trim().slice(0, 120) : null
    const source = typeof body.source === "string" ? body.source.slice(0, 40) : "other"
    const now = new Date().toISOString()
    const db = adminClient()
    const { data: existing, error: lookupError } = await db.from("user_profiles").select("id, email, auth_user_id").eq("email",email).order("last_seen_at",{ascending:false}).limit(1).maybeSingle()
    if (lookupError) return NextResponse.json({ error: "Could not look up profile" }, { status: 500 })

    const profile = { auth_user_id:user.id,device_fingerprint: deviceId, email, name, whatsapp, gender, level, faculty, email_collected_at: now, email_source: source, last_seen_at: now, updated_at: now }
    if (existing) {
      if(existing.auth_user_id&&existing.auth_user_id!==user.id)return NextResponse.json({error:"This student profile is linked to a different account"},{status:403})
      const fields = { auth_user_id:user.id, device_fingerprint:deviceId, last_seen_at:now, updated_at:now,
        ...(name ? {name} : {}), ...(whatsapp ? {whatsapp} : {}), ...(gender ? {gender} : {}),
        ...(level ? {level} : {}), ...(faculty ? {faculty} : {}) }
      const { data:updated, error } = await db.from("user_profiles").update(fields).eq("id", existing.id)
        .or(`auth_user_id.is.null,auth_user_id.eq.${user.id}`).select("id").maybeSingle()
      if (error) return NextResponse.json({ error: "Could not update profile" }, { status: 500 })
      if (!updated) return NextResponse.json({ error: "Profile ownership changed. Please sign in again." }, { status: 409 })
      await ensureEmailPreference(email)
      const response=NextResponse.json({ success: true, profileId: existing.id, isNew: false })
      const signed=profileCookie(existing.id); response.cookies.set(signed.name,signed.value,signed.options)
      return response
    }
    const { data: created, error } = await db.from("user_profiles").insert({ ...profile, first_seen_at: now, page_views: 1, ai_conversations: 0, engagement_score: 0, metadata: { source: "profile_modal" } }).select("id").single()
    if (error) return NextResponse.json({ error: "Could not create profile" }, { status: 500 })
    await db.from("email_collection_events").insert({ profile_id: created.id, email, source, trigger: "user_provided", page_url: request.headers.get("referer") || null })
    await ensureEmailPreference(email)
    await applyNewProfileReferral(created.id)
    const response=NextResponse.json({ success: true, profileId: created.id, isNew: true })
    const signed=profileCookie(created.id); response.cookies.set(signed.name,signed.value,signed.options)
    return response
  } catch {
    return NextResponse.json({ error: "Invalid profile request" }, { status: 400 })
  }
}
