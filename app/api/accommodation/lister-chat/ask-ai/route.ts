import { NextRequest } from "next/server"
import { generateText, type LanguageModel } from "ai"
import { createServiceClient } from "@/lib/supabase/service"
import { createAIModel, isGroqQuotaError } from "@/lib/ai-utils"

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

  // Pull listing context for a grounded answer.
  const { data: accom } = await db
    .from("accommodations")
    .select("name, location, type, min_price, max_price, amenities, description, ai_rules, campus, area")
    .eq("id", accommodationId)
    .maybeSingle()

  const { data: chat } = await db
    .from("chat_histories")
    .select("agreed_price, lister_application_id")
    .eq("session_id", sessionId)
    .eq("accommodation_id", accommodationId)
    .maybeSingle()

  // Store the student's /ai question (kind drives the special UI rendering).
  await db.from("student_lister_messages").insert({
    session_id: sessionId,
    accommodation_id: accommodationId,
    application_id: chat?.lister_application_id ?? null,
    sender: "student",
    kind: "ai_question",
    body: `/ai ${question}`,
    metadata: { ai_query: true },
  })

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
    if (isGroqQuotaError(err)) {
      try {
        const res = await generateText({ model: createAIModel(true).model as LanguageModel, system, prompt: question })
        answer = res.text
      } catch {
        answer = "TobixAI is busy right now. Please ask the agent directly, or try again shortly."
      }
    } else {
      answer = "TobixAI couldn't answer that right now. Please ask the agent directly."
    }
  }

  const { data: aiMsg } = await db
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

  return Response.json({ ok: true, answer, message: aiMsg })
}
