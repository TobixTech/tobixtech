import { createServiceClient } from "@/lib/supabase/service"
import { sendEmail } from "@/lib/email"
import { sendText, normaliseNgWhatsApp } from "@/lib/whatsapp"

/**
 * Chat phases
 * ───────────
 *  Phase 1 ("ai")    — student negotiates with TobixAI only.
 *  Phase 2 ("agent") — a price has been agreed + a code minted, so the human
 *                      lister (agent) joins the conversation. The student can
 *                      still ask the AI via the `/ai` command, but the main
 *                      thread is now student <-> lister.
 *
 * `activateAgentPhase` is called from agreement-code.ts the moment a code is
 * minted. It is best-effort and must never throw back into the minting path.
 */

const SITE = "https://tobixfuoye.com.ng"

export async function activateAgentPhase(opts: {
  sessionId: string
  accommodationId: string
  personCode: string
  agreedPrice: number
  studentName?: string | null
}) {
  const { sessionId, accommodationId, personCode, agreedPrice } = opts
  const studentName = opts.studentName?.trim() || "A student"
  const db = createServiceClient()

  // Find the lister behind this accommodation (via their approved application).
  const { data: application } = await db
    .from("hostel_applications")
    .select("id, applicant_name, applicant_email, applicant_phone, landlord_whatsapp, hostel_name")
    .eq("accommodation_id", accommodationId)
    .order("created_at", { ascending: false })
    .maybeSingle()

  const { data: accom } = await db
    .from("accommodations")
    .select("name, landlord_whatsapp")
    .eq("id", accommodationId)
    .maybeSingle()

  const accommodationName = accom?.name || application?.hostel_name || "the hostel"

  // 1. Flip the chat row into agent phase (idempotent — only sets once).
  const { data: chat } = await db
    .from("chat_histories")
    .select("phase")
    .eq("session_id", sessionId)
    .eq("accommodation_id", accommodationId)
    .maybeSingle()

  await db
    .from("chat_histories")
    .update({
      phase: "agent",
      agent_joined_at: new Date().toISOString(),
      lister_application_id: application?.id ?? null,
      student_name: studentName,
      updated_at: new Date().toISOString(),
    })
    .eq("session_id", sessionId)
    .eq("accommodation_id", accommodationId)

  // Only inject the system message + fire notifications the FIRST time.
  if (chat?.phase === "agent") return

  // 2. Drop a system "agent joined" message into the direct thread.
  await db.from("student_lister_messages").insert({
    session_id: sessionId,
    accommodation_id: accommodationId,
    application_id: application?.id ?? null,
    sender: "system",
    kind: "system",
    body: `Price agreed at NGN ${agreedPrice.toLocaleString("en-NG")}. The hostel agent has joined the chat. You can now discuss roommates, inspection and move-in. Keep all payments on Tobix. Type /ai to ask TobixAI a question anytime.`,
    metadata: { person_code: personCode, agreed_price: agreedPrice },
  })

  // 3. Email the student (best-effort).
  const { data: profile } = await db
    .from("chat_histories")
    .select("user_email")
    .eq("session_id", sessionId)
    .maybeSingle()
  const studentEmail = (profile as { user_email?: string } | null)?.user_email
  if (studentEmail) {
    sendEmail({
      to: studentEmail,
      subject: `Price agreed for ${accommodationName} — your agent has joined`,
      html: `<p>Hi ${studentName},</p>
        <p>Great news! You've agreed a price of <strong>NGN ${agreedPrice.toLocaleString("en-NG")}</strong> for <strong>${accommodationName}</strong>.</p>
        <p>The hostel agent has now joined your chat on Tobix. You can discuss roommates, arrange inspection and finalise move-in directly with them.</p>
        <p><strong>Your booking code:</strong> ${personCode}</p>
        <p>Continue the conversation and pay safely (held in escrow until inspection) here: <a href="${SITE}/booking/${personCode}">${SITE}/booking/${personCode}</a></p>
        <p>Reminder: keep all payments on Tobix. Never pay an agent directly — your money is only protected on the platform.</p>
        <p>— Tobix</p>`,
    }).catch(() => {})
  }

  // 4. WhatsApp + email the lister (best-effort).
  const listerWa = application?.landlord_whatsapp || application?.applicant_phone || accom?.landlord_whatsapp
  if (listerWa) {
    sendText(
      normaliseNgWhatsApp(listerWa),
      `Tobix: ${studentName} just agreed NGN ${agreedPrice.toLocaleString("en-NG")} for ${accommodationName} and started a chat with you. Open ${SITE}/partner/dashboard to reply. Keep all payments on Tobix escrow.`,
    ).catch(() => {})
  }
  if (application?.applicant_email) {
    sendEmail({
      to: application.applicant_email,
      subject: `New booking chat — ${studentName} agreed NGN ${agreedPrice.toLocaleString("en-NG")}`,
      html: `<p>Hi ${application.applicant_name || "there"},</p>
        <p><strong>${studentName}</strong> has agreed a price of <strong>NGN ${agreedPrice.toLocaleString("en-NG")}</strong> for <strong>${accommodationName}</strong> and opened a chat with you on Tobix.</p>
        <p>Log in to your dashboard to reply, discuss roommates and arrange inspection: <a href="${SITE}/partner/dashboard">${SITE}/partner/dashboard</a></p>
        <p>Booking code: <strong>${personCode}</strong></p>
        <p>Important: all payments must stay on Tobix escrow. Asking a student to pay you directly is against our rules and will get your listing removed.</p>
        <p>— Tobix</p>`,
    }).catch(() => {})
  }
}

/**
 * Drop a "payment received" sticker into the student<->lister thread so the
 * lister instantly sees the student has paid (held in escrow). Called from the
 * Paystack verify route and webhook. Idempotent per person code.
 */
export async function postPaymentSticker(opts: { personCode: string; amount: number }) {
  const { personCode, amount } = opts
  const db = createServiceClient()

  const { data: chat } = await db
    .from("chat_histories")
    .select("session_id, accommodation_id, lister_application_id, student_name")
    .eq("agreement_code", personCode)
    .maybeSingle()
  if (!chat?.session_id) return

  const { data: existing } = await db
    .from("student_lister_messages")
    .select("id")
    .eq("session_id", chat.session_id)
    .eq("kind", "payment_sticker")
    .contains("metadata", { person_code: personCode })
    .maybeSingle()
  if (existing) return

  const who = chat.student_name ?? "The student"
  await db.from("student_lister_messages").insert({
    session_id: chat.session_id,
    accommodation_id: chat.accommodation_id,
    application_id: chat.lister_application_id ?? null,
    sender: "system",
    kind: "payment_sticker",
    body: `${who} has paid NGN ${Number(amount).toLocaleString("en-NG")} — held safely in Tobix escrow until inspection. Code ${personCode}.`,
    metadata: { person_code: personCode, amount },
  })

  await db
    .from("chat_histories")
    .update({ lister_unread: 1, updated_at: new Date().toISOString() })
    .eq("session_id", chat.session_id)
    .eq("accommodation_id", chat.accommodation_id)
}
