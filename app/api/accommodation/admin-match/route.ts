import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { NextResponse } from "next/server"

function getDb() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

export async function POST(req: Request) {
  const { seekerAId, seekerBId } = await req.json()

  if (!seekerAId || !seekerBId) {
    return NextResponse.json({ error: "Missing seekerAId or seekerBId" }, { status: 400 })
  }

  const db = getDb()

  // Fetch both seeker rows in full
  const [{ data: seekerA, error: errA }, { data: seekerB, error: errB }] = await Promise.all([
    db.from("roommate_seekers").select("*").eq("id", seekerAId).single(),
    db.from("roommate_seekers").select("*").eq("id", seekerBId).single(),
  ])

  console.log("[admin-match] seekerA:", seekerA?.full_name, "errA:", errA?.message)
  console.log("[admin-match] seekerB:", seekerB?.full_name, "errB:", errB?.message)

  if (!seekerA || !seekerB) {
    return NextResponse.json({ error: "One or both seekers not found", errA: errA?.message, errB: errB?.message }, { status: 404 })
  }

  console.log("[admin-match] seekerA session:", seekerA.session_id, "accommodation:", seekerA.accommodation_id)
  console.log("[admin-match] seekerB session:", seekerB.session_id, "accommodation:", seekerB.accommodation_id)

  // 1. Update both seekers to matched status
  await Promise.all([
    db.from("roommate_seekers").update({
      status: "matched",
      matched_with: seekerBId,
      admin_matched: true,
      user_consent: "pending",
      partner_consent: "pending",
      match_proposed_by: "admin",
      updated_at: new Date().toISOString(),
    }).eq("id", seekerAId),
    db.from("roommate_seekers").update({
      status: "matched",
      matched_with: seekerAId,
      admin_matched: true,
      user_consent: "pending",
      partner_consent: "pending",
      match_proposed_by: "admin",
      updated_at: new Date().toISOString(),
    }).eq("id", seekerBId),
  ])

  // 2. Log match notifications for admin audit trail
  await db.from("roommate_match_notifications").insert([
    {
      seeker_id: seekerAId,
      partner_id: seekerBId,
      session_id: seekerA.session_id,
      accommodation_id: seekerA.accommodation_id,
      notification_type: "match_found",
    },
    {
      seeker_id: seekerBId,
      partner_id: seekerAId,
      session_id: seekerB.session_id,
      accommodation_id: seekerB.accommodation_id,
      notification_type: "match_proposal",
    },
  ]).select()

  // 3. Build the match notification messages to inject into each user's chat
  const matchFoundPayload = JSON.stringify({
    partner_faculty: seekerB.faculty ?? "Not stated",
    partner_level: seekerB.level ?? "Not stated",
    partner_gender: seekerB.gender ?? "Not stated",
    partner_tribe: seekerB.tribe ?? "Not stated",
    partner_religion: seekerB.religion ?? "Not stated",
    seeker_id: String(seekerAId),
    partner_id: String(seekerBId),
    accommodation_id: String(seekerA.accommodation_id),
    matched_by: "admin",
  })

  const matchProposalPayload = JSON.stringify({
    partner_faculty: seekerA.faculty ?? "Not stated",
    partner_level: seekerA.level ?? "Not stated",
    partner_gender: seekerA.gender ?? "Not stated",
    partner_tribe: seekerA.tribe ?? "Not stated",
    partner_religion: seekerA.religion ?? "Not stated",
    seeker_id: String(seekerBId),
    partner_id: String(seekerAId),
    accommodation_id: String(seekerB.accommodation_id),
    matched_by: "admin",
  })

  const matchFoundMsg = {
    role: "assistant",
    id: crypto.randomUUID(),
    parts: [{ type: "text", text: `[MATCH_FOUND: ${matchFoundPayload}]` }],
  }

  const matchProposalMsg = {
    role: "assistant",
    id: crypto.randomUUID(),
    parts: [{ type: "text", text: `[MATCH_PROPOSAL: ${matchProposalPayload}]` }],
  }

  // 4. Inject into seekerA's chat history
  const { data: chatA, error: chatAErr } = await db
    .from("chat_histories")
    .select("id, messages")
    .eq("session_id", seekerA.session_id)
    .eq("accommodation_id", seekerA.accommodation_id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  console.log("[admin-match] chatA found:", !!chatA, "chatAErr:", chatAErr?.message)

  let chatAResult: "updated" | "created" | "error" = "error"
  if (chatA) {
    const msgs = Array.isArray(chatA.messages) ? chatA.messages : []
    const { error: upErr } = await db.from("chat_histories").update({
      messages: [...msgs, matchFoundMsg],
      updated_at: new Date().toISOString(),
    }).eq("id", chatA.id)
    console.log("[admin-match] chatA update error:", upErr?.message)
    chatAResult = upErr ? "error" : "updated"
  } else {
    // No existing chat — create one with just the notification
    const { data: accomRow } = await db.from("accommodations").select("name").eq("id", seekerA.accommodation_id).single()
    const { error: insErr } = await db.from("chat_histories").insert({
      session_id: seekerA.session_id,
      accommodation_id: seekerA.accommodation_id,
      accommodation_name: accomRow?.name ?? seekerA.accommodation_name ?? "Unknown",
      messages: [matchFoundMsg],
    })
    console.log("[admin-match] chatA insert error:", insErr?.message)
    chatAResult = insErr ? "error" : "created"
  }

  // 5. Inject into seekerB's chat history
  const { data: chatB, error: chatBErr } = await db
    .from("chat_histories")
    .select("id, messages")
    .eq("session_id", seekerB.session_id)
    .eq("accommodation_id", seekerB.accommodation_id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  console.log("[admin-match] chatB found:", !!chatB, "chatBErr:", chatBErr?.message)

  let chatBResult: "updated" | "created" | "error" = "error"
  if (chatB) {
    const msgs = Array.isArray(chatB.messages) ? chatB.messages : []
    const { error: upErr } = await db.from("chat_histories").update({
      messages: [...msgs, matchProposalMsg],
      updated_at: new Date().toISOString(),
    }).eq("id", chatB.id)
    console.log("[admin-match] chatB update error:", upErr?.message)
    chatBResult = upErr ? "error" : "updated"
  } else {
    const { data: accomRow } = await db.from("accommodations").select("name").eq("id", seekerB.accommodation_id).single()
    const { error: insErr } = await db.from("chat_histories").insert({
      session_id: seekerB.session_id,
      accommodation_id: seekerB.accommodation_id,
      accommodation_name: accomRow?.name ?? seekerB.accommodation_name ?? "Unknown",
      messages: [matchProposalMsg],
    })
    console.log("[admin-match] chatB insert error:", insErr?.message)
    chatBResult = insErr ? "error" : "created"
  }

  console.log("[admin-match] done. chatA:", chatAResult, "chatB:", chatBResult)

  return NextResponse.json({
    success: true,
    seekerA: seekerA.full_name,
    seekerB: seekerB.full_name,
    chatAResult,
    chatBResult,
  })
}
