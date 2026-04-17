/**
 * Hybrid Tobix Landlord Bot brain.
 *
 * Rigid/deterministic for anything money-related (codes, payments, confirms).
 * AI fallback via Groq for general questions. Never lets the AI decide
 * payment amounts or release decisions.
 */

import { createClient as createServerSupabase } from "@/lib/supabase/server"
import { sendText, sendPaymentLink, normaliseNgWhatsApp } from "@/lib/whatsapp"

// Match a group code (6 alphanum) optionally followed by "-N" (1..4)
const CODE_REGEX = /\b([A-Z0-9]{6})(?:-([1-4]))?\b/i

interface ResolvedCode {
  personCode: string
  groupCode: string
  slotNumber: number | null
}

function parseCodeFromText(text: string): ResolvedCode | null {
  if (!text) return null
  const m = text.toUpperCase().match(CODE_REGEX)
  if (!m) return null
  const groupCode = m[1]
  const slotNumber = m[2] ? parseInt(m[2], 10) : null
  const personCode = slotNumber ? `${groupCode}-${slotNumber}` : groupCode
  return { personCode, groupCode, slotNumber }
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

// ---------- Built-in deterministic commands ----------

async function handleHelp(from: string) {
  const welcome = await getSetting(
    "bot_welcome_message",
    "Hi! I am the Tobix Landlord bot.",
  )
  await sendText(
    from,
    `${welcome}\n\nWhat you can send me:\n` +
      `• Your accommodation code (e.g. *TBX4K9* or *TBX4K9-2*)\n` +
      `• *STATUS <code>* — check payment + roommate status\n` +
      `• *HELP* — show this menu\n` +
      `• *AGENT* — request a Tobix staff member\n\n` +
      `Payments go through Tobix escrow. Funds are held safely until after you inspect the apartment.`,
  )
}

async function handleStatus(from: string, codeText: string) {
  const parsed = parseCodeFromText(codeText)
  if (!parsed) {
    await sendText(from, "Please send STATUS followed by your code, e.g. *STATUS TBX4K9-1*.")
    return
  }
  await handleCode(from, parsed, /* statusOnly */ true)
}

async function handleAgentRequest(from: string) {
  await sendText(
    from,
    "Noted. A Tobix staff member will reach out to you here shortly. " +
      "If this is about a booking, please also share your code so we can pull up your details.",
  )
  // Flag this as needing human handoff via message log (admin UI can filter on `kind='agent_request'`)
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

// ---------- Core: resolve a code + respond ----------

async function handleCode(from: string, parsed: ResolvedCode, statusOnly = false) {
  const db = await createServerSupabase()

  // 1. Find the agreement code (person code)
  const { data: ac } = await db
    .from("agreement_codes")
    .select(
      "id, code, group_id, slot_number, share_amount, payment_status, accommodation_id, accommodation_name, occupant_name, verified_by_name, negotiated_price",
    )
    .eq("code", parsed.personCode)
    .maybeSingle()

  if (!ac) {
    await sendText(
      from,
      `I could not find a booking with code *${parsed.personCode}*. Double-check the code you got from TobixAI and try again, or type *AGENT* to speak to a staff member.`,
    )
    return
  }

  // 2. Pull the group for full context
  const { data: group } = await db
    .from("booking_groups")
    .select(
      "id, group_code, accommodation_name, total_price, max_occupants, current_occupants, status, inspection_status, inspection_deadline",
    )
    .eq("id", ac.group_id ?? "")
    .maybeSingle()

  // 3. Link this WhatsApp number to this slot for future auto-routing
  await db
    .from("agreement_codes")
    .update({ occupant_whatsapp: from })
    .eq("id", ac.id)

  // 4. Build a friendly reply
  const apartment = group?.accommodation_name ?? ac.accommodation_name ?? "Your apartment"
  const total = group?.total_price ?? ac.negotiated_price ?? 0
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
        `Send your code again to get a fresh payment link.`,
      { relatedGroupId: group?.id ?? null, relatedCode: ac.code },
    )
    return
  }

  // 5. Need to pay — create a Paystack link and send it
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
      "I can help with accommodation codes, payment, and booking status. " +
        "Type *HELP* to see options, or *AGENT* to reach a Tobix staff member.",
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
              "You are the Tobix Landlord bot on WhatsApp. You help FUOYE students safely pay for and move into student accommodations via the Tobix escrow platform. " +
              "You NEVER quote specific prices, never promise refunds, and never share agent/landlord contacts — Tobix handles all of that. " +
              "Keep replies under 4 short lines. If the student is asking about payment, prices, roommates, or a specific booking, tell them to send their 6-character accommodation code (e.g. TBX4K9 or TBX4K9-2). " +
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

  const upper = raw.toUpperCase()

  // 1. Built-in commands
  if (upper === "HELP" || upper === "START" || upper === "HI" || upper === "HELLO") {
    await handleHelp(from)
    return
  }
  if (upper === "AGENT" || upper === "HUMAN" || upper.includes("TALK TO")) {
    await handleAgentRequest(from)
    return
  }
  if (upper.startsWith("STATUS")) {
    await handleStatus(from, raw.slice("STATUS".length))
    return
  }

  // 2. Code detection — the primary flow
  const parsed = parseCodeFromText(raw)
  if (parsed) {
    await handleCode(from, parsed)
    return
  }

  // 3. AI fallback for everything else
  await aiFallback(from, raw)
}
