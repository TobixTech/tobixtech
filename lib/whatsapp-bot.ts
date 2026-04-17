/**
 * Hybrid Tobix bot brain.
 *
 * Rigid/deterministic for anything money-related (codes, payments, confirms).
 * AI fallback via Groq for general questions. Never lets the AI decide
 * payment amounts or release decisions.
 */

import { createClient as createServerSupabase } from "@/lib/supabase/server"
import { sendText, sendPaymentLink, normaliseNgWhatsApp } from "@/lib/whatsapp"

// Accept anything that looks like a booking code:
//   - 4 to 16 chars, letters/digits/hyphens
//   - must start and end alphanumeric
//   - must contain at least one letter AND at least one digit
// Matches: TBX4K9, TBX4K9-2, FX-2198K, HOSTEL-A1, 4K9-2025B, etc.
// Does NOT match: HELLO, AGENT, 123456, STATUS.
const CODE_TOKEN_REGEX = /[A-Z0-9][A-Z0-9-]{2,14}[A-Z0-9]/g

function extractCodeCandidates(text: string): string[] {
  if (!text) return []
  const upper = text.toUpperCase().trim()

  const all = new Set<string>()

  // 1) If the whole message (minus leading/trailing punctuation) is a single token, prefer it.
  const whole = upper.replace(/^[^A-Z0-9]+|[^A-Z0-9]+$/g, "")
  if (/^[A-Z0-9][A-Z0-9-]*[A-Z0-9]$/.test(whole) && whole.length >= 4 && whole.length <= 16) {
    all.add(whole)
  }

  // 2) Scan the message for any embedded code-like tokens.
  const matches = upper.matchAll(CODE_TOKEN_REGEX)
  for (const m of matches) all.add(m[0])

  // 3) Keep only tokens that mix letters and digits (filters out plain words).
  return Array.from(all).filter((t) => /[A-Z]/.test(t) && /[0-9]/.test(t))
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

  const { data: ac } = await db
    .from("agreement_codes")
    .select(
      "id, code, group_id, slot_number, share_amount, payment_status, accommodation_id, accommodation_name, occupant_name, verified_by_name, negotiated_price, agreed_price",
    )
    .eq("code", code)
    .maybeSingle()

  if (!ac) return null

  const { data: group } = await db
    .from("booking_groups")
    .select(
      "id, group_code, accommodation_name, total_price, max_occupants, current_occupants, status, inspection_status, inspection_deadline",
    )
    .eq("id", ac.group_id ?? "")
    .maybeSingle()

  return { ac, group }
}

async function resolveGroupOnly(
  code: string,
): Promise<{ groupCode: string; slots: number; name: string | null } | null> {
  try {
    const db = await createServerSupabase()
    const { data: group } = await db
      .from("booking_groups")
      .select("group_code, max_occupants, accommodation_name")
      .eq("group_code", code)
      .maybeSingle()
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
      `• Your booking code (e.g. *TBX4K9*, *TBX4K9-2*, or *FX-2198K*)\n` +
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
        `Your share (${formatNaira(share)}) is already *PAID* and held by Tobix escrow.${inspection}`,
      { relatedGroupId: group?.id ?? null, relatedCode: ac.code },
    )
    return
  }

  if (statusOnly) {
    await sendText(
      from,
      `*${apartment}* — code *${ac.code}*\n` +
        `Status: *UNPAID*\nYour share: ${formatNaira(share)}\n` +
        (isShared
          ? `Group: ${group?.current_occupants ?? 1}/${group?.max_occupants ?? 1} occupants\n`
          : "") +
        `Send your code again (without STATUS) to get a fresh payment link.`,
      { relatedGroupId: group?.id ?? null, relatedCode: ac.code },
    )
    return
  }

  // Need to pay — create a Paystack link and send it
  const initRes = await fetch(
    `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://tobixtech.name.ng"}/api/paystack/accommodation/initialize`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        personCode: ac.code,
        payerWhatsapp: from,
        payerName: ac.occupant_name ?? ac.verified_by_name ?? "",
        source: "whatsapp_bot",
      }),
    },
  ).catch(() => null)

  const initData = initRes ? await initRes.json().catch(() => null) : null
  const url: string | undefined = initData?.authorization_url

  if (!url) {
    await sendText(
      from,
      `I had trouble generating your payment link right now. Please try again in a minute or type *AGENT* for help.`,
      { relatedGroupId: group?.id ?? null, relatedCode: ac.code },
    )
    return
  }

  const bodyLines = [
    `Apartment: ${apartment}`,
    `Your code: ${ac.code}`,
    `Your share: ${formatNaira(share)}`,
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

// ---------- AI fallback ----------

async function aiFallback(from: string, text: string) {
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

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          {
            role: "system",
            content:
              "You are the Tobix bot on WhatsApp. You help FUOYE students safely pay for and move into student accommodations via the Tobix escrow platform. " +
              "You NEVER quote specific prices, never promise refunds, and never share agent/landlord contacts — Tobix handles all of that. " +
              "Keep replies under 4 short lines. If the student is asking about payment, prices, roommates, or a specific booking, tell them to send their booking code (e.g. TBX4K9, TBX4K9-2, or FX-2198K). " +
              "If they want to speak to a human, tell them to reply 'AGENT'.",
          },
          { role: "user", content: text },
        ],
        temperature: 0.4,
        max_tokens: 220,
      }),
    })
    const data = await res.json()
    const reply: string =
      data?.choices?.[0]?.message?.content ??
      "I can help with codes and payments. Type HELP to see options."
    await sendText(from, reply.slice(0, 900))
  } catch (err) {
    console.error("[whatsapp-bot] AI fallback failed:", err)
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
        "Please send STATUS followed by your code, e.g. *STATUS TBX4K9-1* or *STATUS FX-2198K*.",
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
