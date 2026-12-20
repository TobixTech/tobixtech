import { NextResponse } from "next/server"
import {applyNewProfileReferral,profileCookie} from "@/lib/exam-shares"
import {createClient} from "@/lib/supabase/server"
import {ensureEmailPreference} from "@/lib/email-preferences"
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
    // The authenticated email is authoritative; browser localStorage is only a cache.
    const email=user.email.trim().toLowerCase()
    const name=typeof body.name==="string"?body.name.trim().slice(0,120):null
    if(typeof body.email==="string"&&body.email.trim().toLowerCase()!==email)
      return NextResponse.json({error:"Profile email does not match verified account"},{status:403})
    if(!/^tbx-[a-z0-9-]+$/i.test(deviceId))
      return NextResponse.json({error:"Invalid browser identifier"},{status:400})

    const supabase = getAdminClient()
    const now = new Date().toISOString()
    // Resolve the verified owner first, then claim only an unlinked legacy email.
    const byOwner=await supabase.from("user_profiles")
      .select("id,auth_user_id,email,name,page_views,ai_conversations")
      .eq("auth_user_id",user.id).maybeSingle()
    if(byOwner.error)return NextResponse.json({error:"Could not load verified profile"},{status:503})
    let existing=byOwner.data
    if(!existing){
      const byEmail=await supabase.from("user_profiles")
       .select("id,auth_user_id,email,name,page_views,ai_conversations")
       .eq("email",email).maybeSingle()
      if(byEmail.error)return NextResponse.json({error:"Could not find saved profile"},{status:503})
      existing=byEmail.data
    }
    if(existing&&existing.auth_user_id&&existing.auth_user_id!==user.id)
      return NextResponse.json({error:"This profile is linked to another verified account"},{status:409})

    if (existing) {
      if(existing.auth_user_id&&existing.auth_user_id!==user.id)return NextResponse.json({error:"Profile ownership mismatch"},{status:403})
      const { data:updated, error: updateError } = await supabase
        .from("user_profiles")
        .update({
          auth_user_id:user.id,
          last_seen_at: now,
          page_views: (existing.page_views || 0) + 1,
          updated_at: now,
          device_fingerprint: deviceId,
          ...(!existing.name&&name ? { name } : {}),
        })
        .eq("id", existing.id)
        .or(`auth_user_id.is.null,auth_user_id.eq.${user.id}`)
        .select("id,auth_user_id").maybeSingle()
      if (updateError) {
        console.error("[profile/track] failed to update profile", updateError)
        return NextResponse.json({ error: "Could not update profile" }, { status: 500 })
      }
      if(!updated)return NextResponse.json({error:"Profile ownership changed. Please sign in again."},{status:409})
      await ensureEmailPreference(email)
      const response=NextResponse.json({ profileId: existing.id, pageViews: (existing.page_views || 0) + 1, created: false, email, name: existing.name })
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
    await ensureEmailPreference(email)
    await applyNewProfileReferral(created.id)
    const response=NextResponse.json({ profileId: created.id, created: true, email, name })
    const signed=profileCookie(created.id);response.cookies.set(signed.name,signed.value,signed.options)
    return response
  } catch {
    return NextResponse.json({ error: "Invalid tracking request" }, { status: 400 })
  }
}
