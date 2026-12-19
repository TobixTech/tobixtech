import { NextRequest } from "next/server"
import { generateText, type LanguageModel } from "ai"
import { createServiceClient } from "@/lib/supabase/service"
import { createAIModel } from "@/lib/ai-utils"

/**
 * The `/ai` command inside Phase 2.
 *
 * Once the agent has joined, the main thread is student <-> lister. But the
 * student can still ask TobixAI a quick factual question (about the hostel,
 * the platform rules, escrow, etc.) by typing `/ai <question>`. Both the
 * question and the AI answer are stored in the same thread, clearly tagged,
 * so the lister sees the context too.
 */

export const maxDuration = 30

export async function POST(req: NextRequest) {
  const payload = await req.json().catch(() => ({}))
  const sessionId = payload.session_id ?? payload.sessionId
  const accommodationId = payload.accommodation_id ?? payload.accommodationId
  const question = payload.question
  if (!sessionId || !accommodationId || !question?.trim()) {
    return Response.json({ error: "Missing params" }, { status: 400 })
  }

  const db = createServiceClient()

  // Confirm the conversation exists before writing messages or calling the model.
  const { data: existingChat, error: chatLookupError } = await db
    .from("chat_histories")
    .select("id, agreed_price, lister_application_id")
    .eq("session_id", sessionId)
    .is("auth_user_id", null)
    .is("booking_flow", null)
    .eq("accommodation_id", accommodationId)
    .maybeSingle()
  if (chatLookupError) {
    console.error("[accommodation/ask-ai] chat lookup failed", chatLookupError.message)
    return Response.json({ error: "We could not load this accommodation chat." }, { status: 500 })
  }
  if (!existingChat) {
    return Response.json({ error: "This accommodation chat could not be found. Please reopen the listing and try again." }, { status: 404 })
  }

  // Pull listing context for a grounded answer.
  const { data: accom } = await db
    .from("accommodations")
    .select("name, location, type, min_price, max_price, amenities, description, ai_rules, campus, area")
    .eq("id", accommodationId)
    .maybeSingle()

  const chat = existingChat

  // Store the student's /ai question (kind drives the special UI rendering).
  const { error: questionInsertError } = await db.from("student_lister_messages").insert({
    session_id: sessionId,
    accommodation_id: accommodationId,
    application_id: chat.lister_application_id ?? null,
    sender: "student",
    kind: "ai_question",
    body: `/ai ${question}`,
    metadata: { ai_query: true },
  })
  if (questionInsertError) {
    console.error("[accommodation/ask-ai] question insert failed", questionInsertError.message)
    return Response.json({ error: "Your question could not be saved. Please try again." }, { status: 500 })
  }

  const system = `You are TobixAI, the assistant for Tobix, a FUOYE student accommodation platform.
A price has ALREADY been agreed for this hostel and the student is now chatting with the human agent.
Answer the student's question briefly and helpfully. Do NOT re-negotiate price (it is locked${
    chat?.agreed_price ? ` at NGN ${chat.agreed_price.toLocaleString("en-NG")}` : ""
  }).
Always remind students to keep payments on Tobix (escrow until inspection) if money comes up.
Hostel context:
- Name: ${accom?.name ?? "n/a"}
- Location: ${accom?.location ?? "n/a"} (${accom?.area ?? ""}, ${accom?.campus ?? ""} campus)
- Type: ${accom?.type ?? "n/a"}
- Price range: NGN ${accom?.min_price ?? "?"}–${accom?.max_price ?? "?"}
- Amenities: ${(accom?.amenities ?? []).join(", ") || "n/a"}
- Description: ${accom?.description ?? "n/a"}
- House rules: ${accom?.ai_rules ?? "none specified"}
Keep answers under 90 words.`

  let answer = ""
  try {
    const res = await generateText({ model: createAIModel().model as LanguageModel, system, prompt: question })
    answer = res.text
  } catch (err) {
    // Provider errors are not limited to quota errors. Retry every initial
    // failure with the independent Gateway model so the chat does not appear
    // stuck when a provider key, model, or upstream service has a problem.
    console.error("[accommodation/ask-ai] primary model failed; retrying fallback", err)
    try {
      const res = await generateText({ model: createAIModel(true).model as LanguageModel, system, prompt: question })
      answer = res.text
    } catch (fallbackError) {
      console.error("[accommodation/ask-ai] fallback model failed", fallbackError)
      answer = "TobixAI is temporarily unavailable. Please ask the agent directly, or try again shortly."
    }
  }

  const { data: aiMsg, error: aiInsertError } = await db
    .from("student_lister_messages")
    .insert({
      session_id: sessionId,
      accommodation_id: accommodationId,
      application_id: chat?.lister_application_id ?? null,
      sender: "ai",
      kind: "ai",
      body: answer,
      metadata: { ai_answer: true },
    })
    .select("id, sender, body, kind, created_at")
    .single()

  if (aiInsertError || !aiMsg) {
    console.error("[accommodation/ask-ai] answer insert failed", aiInsertError?.message ?? "missing inserted message")
    return Response.json({ error: "The answer was generated but could not be saved. Please try again." }, { status: 500 })
  }

  return Response.json({ ok: true, answer, message: aiMsg })
}
