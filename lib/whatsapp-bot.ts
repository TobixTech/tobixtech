/**
 * Hybrid Tobix bot brain.
 *
 * Rigid/deterministic for anything money-related (codes, payments, confirms).
 * AI fallback via Groq for general questions. Never lets the AI decide
 * payment amounts or release decisions.
 */

import { createClient as createServerSupabase } from "@/lib/supabase/server"
import { sendText, sendPaymentLink, normaliseNgWhatsApp } from "@/lib/whatsapp"
import { initializeKorapayPayment } from "@/lib/paystack-init" // legacy module path; implementation is Korapay-only
import { formatAgreementPaymentBreakdown, getAgreementPaymentBreakdown } from "@/lib/agreement-payment-breakdown"

// Strict code formats the bot will accept:
//   - New TBX-XXXXX format: "TBX-" followed by 4-6 uppercase letters/digits, optional "-1".."-9" slot suffix
//       e.g. TBX-EWFDB, TBX-EWFDB-1, TBX-2A4F9, TBX-2A4F9-2
//   - Legacy 6-char format: exactly 6 uppercase alphanumerics (must have letter+digit), optional slot suffix
//       e.g. TBX4K9, TBX4K9-1, KPL83M
//   - Legacy FX-format (pre-migration bookings)
//       e.g. FX-2198K, FX-4823X
// Nothing else is treated as a code — prevents false positives on greetings, agent keywords, or phone numbers.
const TBX_DASH_REGEX     = /\bTBX-[A-Z0-9]{4,6}(?:-[1-9])?\b/g   // TBX-EWFDB, TBX-EWFDB-2
const LEGACY_6CHAR_REGEX = /\b[A-Z0-9]{6}(?:-[1-4])?\b/g          // TBX4K9, TBX4K9-1
const LEGACY_FX_REGEX    = /\bFX-[A-Z0-9]{4,8}\b/g                // FX-2198K

function extractCodeCandidates(text: string): string[] {
  if (!text) return []
  const upper = text.toUpperCase().trim()

  const all = new Set<string>()

  // 1) New TBX-XXXXX format (always valid if it matches the pattern)
  for (const m of upper.matchAll(TBX_DASH_REGEX)) {
    all.add(m[0])
  }

  // 2) Legacy 6-char format (must contain at least one letter AND one digit to avoid "123456")
  for (const m of upper.matchAll(LEGACY_6CHAR_REGEX)) {
    const base = m[0].split("-")[0]
    if (/[A-Z]/.test(base) && /[0-9]/.test(base)) {
      all.add(m[0])
    }
  }

  // 3) Legacy FX- tokens (always valid if they match, they are historical records)
  for (const m of upper.matchAll(LEGACY_FX_REGEX)) {
    all.add(m[0])
  }

  return Array.from(all)
}

async function getSetting(key: string, fallback: string): Promise<string> {
  try {
    const db = await createServerSupabase()
    const { data } = await db.from("site_settings").select("value").eq("key", key).maybeSingle()
    return data?.value ?? fallback
  } catch {
    return fallback
  }
}

function formatNaira(amount: number | null | undefined): string {
  const n = Number(amount ?? 0)
  return `NGN ${n.toLocaleString("en-NG")}`
}

// ---------- DB lookups ----------

async function resolveCode(
  code: string,
): Promise<{ ac: any; group: any } | null> {
  const db = await createServerSupabase()

  // First try the current code, then fall back to legacy_code (FX- codes migrated to TBX).
  // This lets landlords / students who still have an old FX- code get the modern record.
  let { data: ac } = await db
    .from("agreement_codes")
    .select(
      "id, code, group_id, slot_number, share_amount, payment_status, accommodation_id, accommodation_name, occupant_name, verified_by_name, negotiated_price, agreed_price",
    )
    .eq("code", code)
    .maybeSingle()

  if (!ac) {
    const { data: legacyAc } = await db
      .from("agreement_codes")
      .select(
        "id, code, group_id, slot_number, share_amount, payment_status, accommodation_id, accommodation_name, occupant_name, verified_by_name, negotiated_price, agreed_price",
      )
      .eq("legacy_code", code)
      .maybeSingle()
    ac = legacyAc
  }

  if (!ac) return null

  const { data: group } = await db
    .from("booking_groups")
    .select(
      "id, group_code, accommodation_name, total_price, max_occupants, current_occupants, status, inspection_status, inspection_deadline",
    )
    .eq("id", ac.group_id ?? "")
    .maybeSingle()

  // If the group has status 'merged', try to find the new merged group
  if (group?.status === "merged") {
    // Look for another group with same accommodation and different ID that this might have merged into
    const { data: mergedGroup } = await db
      .from("booking_groups")
      .select(
        "id, group_code, accommodation_name, total_price, max_occupants, current_occupants, status, inspection_status, inspection_deadline",
      )
      .neq("id", group.id)
      .neq("status", "merged")
      .neq("status", "cancelled")
      .limit(1)
      .maybeSingle()
    
    if (mergedGroup) {
      return { ac, group: { ...group, merged_into: mergedGroup.group_code, new_group: mergedGroup } }
    }
  }

  return { ac, group }
}

async function resolveGroupOnly(
  code: string,
): Promise<{ groupCode: string; slots: number; name: string | null } | null> {
  try {
    const db = await createServerSupabase()
    let { data: group } = await db
      .from("booking_groups")
      .select("group_code, max_occupants, accommodation_name")
      .eq("group_code", code)
      .maybeSingle()
    if (!group) {
      // Fallback to legacy FX- code
      const { data: legacyGroup } = await db
        .from("booking_groups")
        .select("group_code, max_occupants, accommodation_name")
        .eq("legacy_code", code)
        .maybeSingle()
      group = legacyGroup
    }
    if (!group) return null
    return {
      groupCode: group.group_code,
      slots: group.max_occupants ?? 1,
      name: group.accommodation_name ?? null,
    }
  } catch {
    return null
  }
}

// ---------- Commands ----------

async function handleHelp(from: string) {
  const welcome = await getSetting(
    "bot_welcome_message",
    "Hi! I am the Tobix bot. Share your booking code and I will help you pay and move in safely.",
  )
  await sendText(
    from,
    `${welcome}\n\nWhat you can send me:\n` +
      `• Your booking code (e.g. *TBX-EWFDB*, *TBX-EWFDB-2*, or *TBX4K9*)\n` +
      `• *STATUS <code>* — check payment status\n` +
      `• *HELP* — show this menu\n` +
      `• *AGENT* — request a Tobix staff member\n\n` +
      `Payments go through Tobix escrow. Funds are held safely until after you inspect the apartment.`,
  )
}

async function handleAgentRequest(from: string) {
  await sendText(
    from,
    "Noted. A Tobix staff member will reach out to you here shortly. " +
      "If this is about a booking, please also share your code so we can pull up your details.",
  )
  try {
    const db = await createServerSupabase()
    await db.from("whatsapp_messages").insert({
      direction: "inbound",
      from_number: from,
      body: "[AGENT REQUEST]",
      kind: "agent_request",
    })
  } catch {
    // non-fatal
  }
}

async function replyNotFound(from: string, code: string) {
  // If the code matches a group_code but not a person code, guide them to slot format.
  const group = await resolveGroupOnly(code)
  if (group && group.slots > 1) {
    const examples = Array.from({ length: Math.min(group.slots, 3) }, (_, i) => `*${group.groupCode}-${i + 1}*`).join(", ")
    const apartment = group.name ? ` (${group.name})` : ""
    await sendText(
      from,
      `I found booking group *${group.groupCode}*${apartment}, which has ${group.slots} occupants. Please send your personal code (e.g. ${examples}).`,
    )
    return
  }
  await sendText(
    from,
    `I could not find a booking with code *${code}*. Double-check the code you got from TobixAI and try again, or type *AGENT* to speak to a staff member.`,
  )
}

// ---------- Core: resolve a code + respond ----------

async function handleCode(from: string, code: string, statusOnly = false) {
  const resolved = await resolveCode(code)

  if (!resolved) {
    await replyNotFound(from, code)
    return
  }

  const { ac, group } = resolved

  // Handle merged bookings - direct user to the new group
  if (group?.status === "merged") {
    const newGroup = group.new_group ?? group.merged_into
    if (newGroup) {
      await sendText(
        from,
        `Your booking *${ac.code}* was merged with another booking. ` +
          `Please use the new booking code *${typeof newGroup === 'object' ? newGroup.group_code : newGroup}* instead.\n\n` +
          `Send that code here to check status or pay.`,
        { relatedCode: ac.code },
      )
      return
    }
  }

  // Link this WhatsApp number to this slot for future auto-routing
  try {
    const db = await createServerSupabase()
    await db.from("agreement_codes").update({ occupant_whatsapp: from }).eq("id", ac.id)
  } catch {
    // non-fatal
  }

  // Build a friendly reply
  const apartment = group?.accommodation_name ?? ac.accommodation_name ?? "Your apartment"
  const total = group?.total_price ?? ac.agreed_price ?? ac.negotiated_price ?? 0
  const share = ac.share_amount ?? total
  const isShared = (group?.max_occupants ?? 1) > 1
  const paid = ac.payment_status === "paid"
  const breakdown = await getAgreementPaymentBreakdown(ac.code).catch(() => null)
  const breakdownText = breakdown ? `\n\nPayment breakdown:\n${formatAgreementPaymentBreakdown(breakdown)}` : `\n\nYour share: ${formatNaira(share)}`

  // Payment already done
  if (paid) {
    const inspection =
      group?.inspection_status === "pending"
        ? `\n\nYour inspection window is open. A Tobix staff member will contact you to schedule a visit.`
        : group?.inspection_status === "confirmed"
          ? `\n\nYour inspection has been confirmed. Funds will be released to the landlord shortly.`
          : group?.inspection_status === "auto_released"
            ? `\n\nInspection window closed without issues. Funds have been released to the landlord.`
            : ""
    await sendText(
      from,
      `*${apartment}* — code *${ac.code}*\n` +
        `Your share is already *PAID* and held by Tobix escrow.${breakdownText}${inspection}` +
        `\n\nNeed to discuss move-in or a roommate? Your agent is in your chat at *tobixfuoye.com.ng/accommodation* — reopen the same listing to continue.`,
      { relatedGroupId: group?.id ?? null, relatedCode: ac.code },
    )
    return
  }

  if (statusOnly) {
    await sendText(
      from,
      `*${apartment}* — code *${ac.code}*\n` +
        `Status: *UNPAID*\n${breakdownText}\n` +
        (isShared
          ? `Group: ${group?.current_occupants ?? 1}/${group?.max_occupants ?? 1} occupants\n`
          : "") +
        `Send your code again (without STATUS) to get a fresh payment link.`,
      { relatedGroupId: group?.id ?? null, relatedCode: ac.code },
    )
    return
  }

  // Need to pay — create a Korapay link directly (no HTTP self-call to avoid serverless issues)
  console.log("[whatsapp-bot] Initializing Korapay payment for:", ac.code)
  
  const initResult = await initializeKorapayPayment({
    personCode: ac.code,
    payerWhatsapp: from,
    payerName: ac.occupant_name ?? ac.verified_by_name ?? "",
    source: "whatsapp_bot",
  })

  if (!initResult.ok) {
    console.error("[whatsapp-bot] Payment link generation failed:", {
      code: ac.code,
      error: initResult.error,
      status: initResult.status,
      details: initResult.details ?? null,
    })
    await sendText(
      from,
      initResult.error === "bank_payment_unavailable"
        ? `This agreement is routed to bank transfer, but the assigned bank account is not available yet. Please type *AGENT* so Tobix staff can complete your payment setup.`
        : `I had trouble generating your payment link right now. Please try again in a minute or type *AGENT* for help.`,
      { relatedGroupId: group?.id ?? null, relatedCode: ac.code },
    )
    return
  }

  const url = initResult.authorization_url

  const bodyLines = [
    `Apartment: ${apartment}`,
    `Your code: ${ac.code}`,
    ...(breakdown ? ["", "Payment breakdown:", formatAgreementPaymentBreakdown(breakdown)] : [`Your share: ${formatNaira(share)}`]),
  ]
  if (isShared) {
    bodyLines.push(`Group: ${group?.current_occupants ?? 1}/${group?.max_occupants ?? 1} occupants`)
  }
  bodyLines.push(
    "",
    "Payment goes through Tobix escrow. Your money is held safely until after you inspect the apartment.",
  )

  await sendPaymentLink(
    from,
    {
      heading: "Tobix Escrow Payment",
      body: bodyLines.join("\n"),
      footer: "Tobixtech",
      buttonLabel: "Pay Now",
      url,
    },
    { relatedGroupId: group?.id ?? null, relatedCode: ac.code },
  )
}

// ---------- Keyword quick-replies (no AI call needed) ----------
// Handles the most common student questions deterministically.
// Returns true if a reply was sent (so the AI fallback is skipped).

async function tryKeywordReply(from: string, text: string): Promise<boolean> {
  const t = text.toLowerCase().trim()

  // Accommodation / room questions
  if (/\b(accommodat|hostel|room|apartment|house|flat|self.?contain)\b/.test(t)) {
    await sendText(
      from,
      "Looking for accommodation near FUOYE? Visit *tobixfuoye.com.ng/accommodation* to browse listings and negotiate prices with TobixAI.\n\nOnce you agree on a price, you will get a booking code. Send that code here to pay safely through Tobix escrow.",
    )
    return true
  }

  // Payment / escrow / how to pay
  if (/\b(pay|payment|escrow|transfer|bank|account|how.*(pay|book))\b/.test(t)) {
    await sendText(
      from,
      "Payments on Tobix work like this:\n1️⃣ Negotiate on tobixfuoye.com.ng/accommodation\n2️⃣ Get your booking code (starts with TBX)\n3️⃣ Send that code here and I will give you a secure payment link\n4️⃣ Your money is held in escrow until you inspect the apartment\n\nIf you already have a code, send it now!",
    )
    return true
  }

  // Booking code questions
  if (/\b(code|booking code|agreement code|tbx|where.*code|lost.*code|forgot.*code)\b/.test(t)) {
    await sendText(
      from,
      "Your booking code starts with *TBX-* (e.g. TBX-EWFDB or TBX-2A4F9). You can find it in your chat with TobixAI at *tobixfuoye.com.ng/accommodation*.\n\nOnce you have your code, send it here and I will generate your payment link.",
    )
    return true
  }

  // Roommate / merge questions — route to the in-platform agent chat
  if (/\b(roommate|room.?mate|share.*room|merge|join.*room|partner.*room|another.*person)\b/.test(t)) {
    await sendText(
      from,
      "Roommates are arranged with the lister directly inside your chat. Once you agree a price with TobixAI at *tobixfuoye.com.ng/accommodation*, the agent joins that same chat and can pair you with someone who needs a roommate.\n\nKeep all arrangements and payments on Tobix so your escrow protection applies.",
    )
    return true
  }

  // Refund / cancel questions
  if (/\b(refund|cancel|return.*money|money.*back|withdraw)\b/.test(t)) {
    await sendText(
      from,
      "Refunds and cancellations are handled by our team. Please type *AGENT* and a Tobix staff member will assist you directly.",
    )
    return true
  }

  // JAMB / admission questions
  if (/\b(jamb|post.?utme|admission|cut.?off|cutoff|score|result|fuoye|screening)\b/.test(t)) {
    await sendText(
      from,
      "Quick JAMB update: FUOYE's cut-off mark of 160 is the *minimum tolerable score* — not an admission guarantee. Scoring above it means you are eligible, but admission depends on slots and how you rank against other applicants.\n\nFUOYE uses a *Screening Points* formula (no Post-UTME exam): UTME (60pts) + O'Level grades (30pts) + Sitting bonus (10pts) = 100 total.\n\nFor your exact screening score, department requirements, and admission chances, visit *tobixfuoye.com.ng* and chat with TobixAI.\n\nThis WhatsApp bot handles accommodation bookings only.",
    )
    return true
  }

  // Price / cost questions
  if (/\b(price|cost|how much|fee|cheap|expensive|afford)\b/.test(t)) {
    await sendText(
      from,
      "Room prices near FUOYE range from ₦12,000 to ₦150,000 per year depending on type and location. You can negotiate the best deal directly on *tobixfuoye.com.ng/accommodation*.\n\nOnce you agree on a price, send your booking code here to pay.",
    )
    return true
  }

  // Thank you / done
  if (/^(thank|thanks|thank you|ok|okay|noted|alright|cool|great|nice)\b/.test(t)) {
    await sendText(from, "You are welcome! Type *HELP* if you need anything else, or *AGENT* to speak to a staff member.")
    return true
  }

  return false
}

// ---------- AI fallback ----------

async function aiFallback(from: string, text: string) {
  // Try deterministic keyword replies first — no Groq call needed
  const handled = await tryKeywordReply(from, text)
  if (handled) return

  const hybridOn = (await getSetting("bot_hybrid_ai_enabled", "true")) === "true"
  if (!hybridOn) {
    await sendText(
      from,
      "I did not catch that. Type *HELP* to see what I can do, or *AGENT* to reach a staff member.",
    )
    return
  }

  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    await sendText(
      from,
      "I can help with booking codes, payments, and status. Type *HELP* to see options, or *AGENT* to reach a Tobix staff member.",
    )
    return
  }

  const SYSTEM_PROMPT =
    "You are the Tobix bot on WhatsApp. You help FUOYE students safely pay for and move into student accommodations via the Tobix escrow platform. " +
    "You NEVER quote specific prices, never promise refunds, and never share agent/landlord contacts — Tobix handles all of that. " +
    "Keep replies under 4 short lines. If the student is asking about payment, prices, roommates, or a specific booking, tell them to send their booking code (e.g. TBX4K9, TBX4K9-2, or FX-2198K). " +
    "If they want to speak to a human, tell them to reply 'AGENT'."

  async function callGroq(model: string, apiKeyOverride?: string): Promise<string | null> {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKeyOverride ?? apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: text },
          ],
          temperature: 0.4,
          max_tokens: 220,
        }),
      })
      if (res.status === 429 || res.status === 503) return null // quota hit
      const data = await res.json()
      return data?.choices?.[0]?.message?.content ?? null
    } catch {
      return null
    }
  }

  // Try Groq first, then fall back to smaller Groq model
  let reply = await callGroq("llama-3.3-70b-versatile")

  if (!reply) {
    console.warn("[whatsapp-bot] Groq 70b quota hit — trying 8b-instant")
    reply = await callGroq("llama-3.1-8b-instant")
  }

  if (reply) {
    await sendText(from, reply.slice(0, 900))
  } else {
    console.error("[whatsapp-bot] All AI providers failed")
    await sendText(
      from,
      "I can help with codes and payments. Type *HELP* to see options, or *AGENT* to reach a person.",
    )
  }
}

// ---------- Router ----------

export async function routeInbound(opts: { from: string; text: string; waMessageId?: string }) {
  const from = normaliseNgWhatsApp(opts.from)
  const raw = (opts.text ?? "").trim()

  // Log inbound first so every message has an audit row
  try {
    const db = await createServerSupabase()
    await db.from("whatsapp_messages").insert({
      direction: "inbound",
      wa_message_id: opts.waMessageId ?? null,
      from_number: from,
      body: raw,
      kind: "text",
    })
  } catch {
    // non-fatal
  }

  if (!raw) return

  // 1. Menu / greetings (whole-word match so "HI THERE" works but "HIGH" does not)
  if (/^(HELP|HI|HELLO|HEY|START|MENU)\b/i.test(raw)) {
    await handleHelp(from)
    return
  }

  // 2. Agent handoff
  if (/^(AGENT|HUMAN|SUPPORT)\b/i.test(raw) || /\b(TALK TO|SPEAK TO)\b/i.test(raw)) {
    await handleAgentRequest(from)
    return
  }

  // 3. STATUS <code>
  if (/^STATUS\b/i.test(raw)) {
    const after = raw.replace(/^STATUS\b/i, "").trim()
    const candidates = extractCodeCandidates(after)
    if (candidates.length === 0) {
      await sendText(
        from,
        "Please send STATUS followed by your code, e.g. *STATUS TBX-EWFDB* or *STATUS TBX-EWFDB-1*.",
      )
      return
    }
    // Try each candidate against the DB
    for (const code of candidates) {
      const resolved = await resolveCode(code)
      if (resolved) {
        await handleCode(from, code, /* statusOnly */ true)
        return
      }
    }
    // None resolved, show a not-found for the first one
    await replyNotFound(from, candidates[0])
    return
  }

  // 4. Any booking code anywhere in the message — primary flow
  const candidates = extractCodeCandidates(raw)
  for (const code of candidates) {
    const resolved = await resolveCode(code)
    if (resolved) {
      await handleCode(from, code)
      return
    }
  }
  if (candidates.length > 0) {
    // Had a code-shaped token but nothing in the DB
    await replyNotFound(from, candidates[0])
    return
  }

  // 5. Everything else → AI fallback
  await aiFallback(from, raw)
}
