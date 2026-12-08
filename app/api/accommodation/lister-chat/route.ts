import { NextRequest } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { moderateMessage } from "@/lib/chat-moderation"

/**
 * Phase 2 student <-> lister chat (student side).
 *
 *  GET  ?sessionId=&accommodationId=  → returns the message thread + phase
 *  POST { sessionId, accommodationId, body } → student sends a message
 *
 * Messages are moderated: anything that looks like an off-platform payment
 * request is blocked (kept with blocked=true so admins can audit).
 */

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const sessionId = sp.get("session_id") ?? sp.get("sessionId")
  const accommodationId = sp.get("accommodation_id") ?? sp.get("accommodationId")
  if (!sessionId || !accommodationId) {
    return Response.json({ error: "Missing params" }, { status: 400 })
  }

  const db = createServiceClient()

  const { data: chat } = await db
    .from("chat_histories")
    .select("phase, agreed_price, agreement_code, agent_joined_at, accommodation_name, lister_application_id")
    .eq("session_id", sessionId)
    .is("auth_user_id", null)
    .is("booking_flow", null)
    .eq("accommodation_id", accommodationId)
    .maybeSingle()

  if (!chat) return Response.json({ error: "Chat unavailable" }, { status: 404 })
  const agentJoined = chat.phase === "agent"

  // Resolve a friendly lister/agent name for the header.
  let listerName = "Agent"
  if (chat?.lister_application_id) {
    const { data: app } = await db
      .from("hostel_applications")
      .select("applicant_name")
      .eq("id", chat.lister_application_id)
      .maybeSingle()
    if (app?.applicant_name) listerName = app.applicant_name
  }

  const { data: messages } = await db
    .from("student_lister_messages")
    .select("id, sender, body, kind, blocked, block_reason, created_at, metadata")
    .eq("session_id", sessionId)
    .eq("accommodation_id", accommodationId)
    .order("created_at", { ascending: true })

  // Student has now seen the thread — clear their unread badge.
  await db
    .from("chat_histories")
    .update({ student_unread: 0 })
    .eq("session_id", sessionId)
    .is("auth_user_id", null)
    .is("booking_flow", null)
    .eq("accommodation_id", accommodationId)

  return Response.json({
    agentJoined,
    phase: chat?.phase ?? "ai",
    listerName,
    agreedPrice: chat?.agreed_price ?? null,
    agreementCode: chat?.agreement_code ?? null,
    listingName: chat?.accommodation_name ?? null,
    agentJoinedAt: chat?.agent_joined_at ?? null,
    messages: messages ?? [],
  })
}

export async function POST(req: NextRequest) {
  const payload = await req.json().catch(() => ({}))
  const sessionId = payload.session_id ?? payload.sessionId
  const accommodationId = payload.accommodation_id ?? payload.accommodationId
  const body = payload.body
  if (!sessionId || !accommodationId || !body?.trim()) {
    return Response.json({ error: "Missing params" }, { status: 400 })
  }

  const db = createServiceClient()

  // Must be in agent phase to use this channel.
  const { data: chat } = await db
    .from("chat_histories")
    .select("phase, lister_application_id")
    .eq("session_id", sessionId)
    .is("auth_user_id", null)
    .is("booking_flow", null)
    .eq("accommodation_id", accommodationId)
    .maybeSingle()

  if (chat?.phase !== "agent") {
    return Response.json({ error: "Chat is not in agent phase yet" }, { status: 409 })
  }

  // Moderate the outgoing message.
  const verdict = moderateMessage(body)
  if (!verdict.ok) {
    await db.from("student_lister_messages").insert({
      session_id: sessionId,
      accommodation_id: accommodationId,
      application_id: chat.lister_application_id ?? null,
      sender: "student",
      kind: "text",
      body,
      blocked: true,
      block_reason: verdict.reason,
    })
    return Response.json({ blocked: true, reason: verdict.reason }, { status: 200 })
  }

  const { data: inserted } = await db
    .from("student_lister_messages")
    .insert({
      session_id: sessionId,
      accommodation_id: accommodationId,
      application_id: chat.lister_application_id ?? null,
      sender: "student",
      kind: "text",
      body,
    })
    .select("id, sender, body, kind, blocked, created_at")
    .single()

  // Bump the lister's unread badge.
  await db
    .from("chat_histories")
    .update({ lister_unread: 1, updated_at: new Date().toISOString() })
    .eq("session_id", sessionId)
    .is("auth_user_id", null)
    .is("booking_flow", null)
    .eq("accommodation_id", accommodationId)

  return Response.json({ ok: true, message: inserted })
}
