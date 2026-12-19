import { NextRequest } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { moderateMessage } from "@/lib/chat-moderation"
import { sendText } from "@/lib/whatsapp"

/**
 * Lister-side chat inbox.
 *
 * Auth: scoped by partner_token (same model the partner dashboard already
 * uses). A lister only ever sees chats tied to applications carrying their
 * token.
 *
 * GET  ?token=...                      -> list of agent-phase conversations
 * GET  ?token=...&session_id=&accommodation_id=  -> full thread
 * POST { token, session_id, accommodation_id, body } -> send (moderated)
 */

async function listerApplications(db: ReturnType<typeof createServiceClient>, token: string) {
  const { data } = await db
    .from("hostel_applications")
    .select("id, accommodation_id, hostel_name, applicant_name, landlord_whatsapp")
    .eq("partner_token", token)
    .eq("status", "approved")
  return data ?? []
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const token = sp.get("token")
  if (!token) return Response.json({ error: "Missing token" }, { status: 401 })

  const db = createServiceClient()
  const apps = await listerApplications(db, token)
  if (apps.length === 0) return Response.json({ conversations: [] })

  const accommodationIds = apps.map((a) => a.accommodation_id).filter(Boolean)
  const sessionId = sp.get("session_id")
  const accommodationId = sp.get("accommodation_id")

  // ---- Single thread ----
  if (sessionId && accommodationId) {
    if (!accommodationIds.includes(accommodationId)) {
      return Response.json({ error: "Not authorized for this chat" }, { status: 403 })
    }
    const { data: chat } = await db
      .from("chat_histories")
      .select("agreed_price, agreement_code, student_name, accommodation_name")
      .eq("session_id", sessionId)
      .is("auth_user_id", null)
      .is("booking_flow", null)
      .eq("accommodation_id", accommodationId)
      .maybeSingle()

    if (!chat) return Response.json({ error: "Chat unavailable" }, { status: 404 })

    const { data: messages } = await db
      .from("student_lister_messages")
      .select("id, sender, body, kind, blocked, block_reason, created_at, metadata")
      .eq("session_id", sessionId)
      .eq("accommodation_id", accommodationId)
      .order("created_at", { ascending: true })

    // Lister has read the thread — clear their unread badge.
    await db
      .from("chat_histories")
      .update({ lister_unread: 0 })
      .eq("session_id", sessionId)
      .is("auth_user_id", null)
      .is("booking_flow", null)
      .eq("accommodation_id", accommodationId)

    return Response.json({
      agreedPrice: chat?.agreed_price ?? null,
      agreementCode: chat?.agreement_code ?? null,
      studentName: chat?.student_name ?? "Student",
      listingName: chat?.accommodation_name ?? null,
      // Lister never sees the student's /ai sidebar questions — only real msgs.
      messages: (messages ?? []).filter((m) => m.kind !== "ai_question" && m.kind !== "ai"),
    })
  }

  // ---- Conversation list (all agent-phase chats for this lister) ----
  const { data: chats } = await db
    .from("chat_histories")
    .select("session_id, accommodation_id, accommodation_name, student_name, agreed_price, agreement_code, agent_joined_at, lister_unread, updated_at")
    .in("accommodation_id", accommodationIds)
    .is("auth_user_id", null)
    .is("booking_flow", null)
    .eq("phase", "agent")
    .order("updated_at", { ascending: false })

  return Response.json({ conversations: chats ?? [] })
}

export async function POST(req: NextRequest) {
  const payload = await req.json().catch(() => ({}))
  const { token, session_id: sessionId, accommodation_id: accommodationId, body } = payload
  if (!token || !sessionId || !accommodationId || !body?.trim()) {
    return Response.json({ error: "Missing params" }, { status: 400 })
  }

  const db = createServiceClient()
  const apps = await listerApplications(db, token)
  const app = apps.find((a) => a.accommodation_id === accommodationId)
  if (!app) return Response.json({ error: "Not authorized for this chat" }, { status: 403 })

  const { data: chat, error: lookupError } = await db
    .from("chat_histories").select("id")
    .eq("session_id", sessionId).eq("accommodation_id", accommodationId)
    .eq("phase", "agent").eq("lister_application_id", app.id)
    .is("auth_user_id", null).is("booking_flow", null).maybeSingle()
  if (lookupError || !chat) return Response.json({ error: "Chat unavailable" }, { status: 404 })

  // Moderate: block off-platform payment / contact-poaching attempts.
  const verdict = moderateMessage(body)
  if (!verdict.ok) {
    await db.from("student_lister_messages").insert({
      session_id: sessionId,
      accommodation_id: accommodationId,
      application_id: app.id,
      sender: "lister",
      kind: "text",
      body,
      blocked: true,
      block_reason: verdict.reason,
    })
    return Response.json({
      ok: false,
      blocked: true,
      reason: verdict.reason,
      message: verdict.reason,
    })
  }

  const { data: inserted } = await db
    .from("student_lister_messages")
    .insert({
      session_id: sessionId,
      accommodation_id: accommodationId,
      application_id: app.id,
      sender: "lister",
      kind: "text",
      body,
    })
    .select("id, sender, body, kind, created_at")
    .single()

  // Bump the student's unread badge.
  await db
    .from("chat_histories")
    .update({ student_unread: 1, updated_at: new Date().toISOString() })
    .eq("session_id", sessionId)
    .is("auth_user_id", null)
    .is("booking_flow", null)
    .eq("accommodation_id", accommodationId)

  return Response.json({ ok: true, message: inserted })
}
