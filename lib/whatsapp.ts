/**
 * Thin wrapper around Meta's WhatsApp Business Cloud API (Graph API v20).
 *
 * Sandbox-safe: if `whatsapp_sandbox` is true in site_settings OR the required
 * env vars are missing, every outbound call is logged to `whatsapp_messages`
 * with direction='outbound' + kind='sandbox' and returns a fake success.
 *
 * This means you can develop + test the entire bot flow without having
 * connected Meta yet. The moment you paste real credentials and flip
 * `whatsapp_sandbox` to 'false', real messages start going out.
 */

import { createClient as createServerSupabase } from "@/lib/supabase/server"

const GRAPH_BASE = "https://graph.facebook.com/v20.0"

type MessageKind = "text" | "button" | "interactive" | "template" | "payment_link" | "image" | "sandbox"

interface LogOptions {
  direction: "inbound" | "outbound"
  waMessageId?: string | null
  fromNumber?: string | null
  toNumber?: string | null
  body?: string | null
  kind?: MessageKind
  relatedGroupId?: string | null
  relatedCode?: string | null
  payload?: Record<string, unknown>
  error?: string | null
}

export async function logWhatsAppMessage(opts: LogOptions) {
  try {
    const db = await createServerSupabase()
    await db.from("whatsapp_messages").insert({
      direction: opts.direction,
      wa_message_id: opts.waMessageId ?? null,
      from_number: opts.fromNumber ?? null,
      to_number: opts.toNumber ?? null,
      body: opts.body ?? null,
      kind: opts.kind ?? "text",
      related_group_id: opts.relatedGroupId ?? null,
      related_code: opts.relatedCode ?? null,
      payload: opts.payload ?? {},
      error: opts.error ?? null,
    })
  } catch (e) {
    // Never throw from the logger — it must never break the bot flow
    console.error("[whatsapp] log failed:", e)
  }
}

async function getSandboxFlag(): Promise<boolean> {
  try {
    const db = await createServerSupabase()
    const { data } = await db
      .from("site_settings")
      .select("value")
      .eq("key", "whatsapp_sandbox")
      .maybeSingle()
    if (!data) return true
    return data.value !== "false"
  } catch {
    return true
  }
}

function envCreds() {
  return {
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID ?? "",
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN ?? "",
    appSecret: process.env.WHATSAPP_APP_SECRET ?? "",
    verifyToken: process.env.WHATSAPP_VERIFY_TOKEN ?? "",
  }
}

export function hasRealCredentials(): boolean {
  const { phoneNumberId, accessToken } = envCreds()
  return Boolean(phoneNumberId && accessToken)
}

async function sendToGraph(payload: Record<string, unknown>) {
  const { phoneNumberId, accessToken } = envCreds()
  const res = await fetch(`${GRAPH_BASE}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messaging_product: "whatsapp", ...payload }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = typeof data === "object" ? JSON.stringify(data) : String(data)
    throw new Error(`WhatsApp send failed: ${res.status} ${err}`)
  }
  return data
}

/**
 * Normalise a Nigerian WhatsApp number to the E.164-without-plus format
 * Meta expects (e.g. "2348031234567"). Accepts "+234...", "0803...", etc.
 */
export function normaliseNgWhatsApp(raw: string): string {
  const digits = (raw ?? "").replace(/\D/g, "")
  if (!digits) return ""
  if (digits.startsWith("234")) return digits
  if (digits.startsWith("0")) return "234" + digits.slice(1)
  if (digits.length === 10) return "234" + digits
  return digits
}

// ----------------------------------------------------------------
// Public send helpers. All of them are sandbox-safe.
// ----------------------------------------------------------------

interface SendContext {
  relatedGroupId?: string | null
  relatedCode?: string | null
}

export async function sendText(
  to: string,
  body: string,
  ctx: SendContext = {},
): Promise<{ ok: boolean; sandbox: boolean; waMessageId?: string }> {
  const toNum = normaliseNgWhatsApp(to)
  const sandbox = (await getSandboxFlag()) || !hasRealCredentials()

  if (sandbox) {
    await logWhatsAppMessage({
      direction: "outbound",
      toNumber: toNum,
      body,
      kind: "sandbox",
      relatedGroupId: ctx.relatedGroupId,
      relatedCode: ctx.relatedCode,
      payload: { note: "sandbox_mode — message not actually sent" },
    })
    return { ok: true, sandbox: true }
  }

  try {
    const data = await sendToGraph({
      to: toNum,
      type: "text",
      text: { body, preview_url: true },
    })
    const waMessageId = data?.messages?.[0]?.id
    await logWhatsAppMessage({
      direction: "outbound",
      toNumber: toNum,
      body,
      kind: "text",
      waMessageId,
      relatedGroupId: ctx.relatedGroupId,
      relatedCode: ctx.relatedCode,
      payload: data,
    })
    return { ok: true, sandbox: false, waMessageId }
  } catch (err) {
    await logWhatsAppMessage({
      direction: "outbound",
      toNumber: toNum,
      body,
      kind: "text",
      relatedGroupId: ctx.relatedGroupId,
      relatedCode: ctx.relatedCode,
      error: err instanceof Error ? err.message : String(err),
    })
    return { ok: false, sandbox: false }
  }
}

/**
 * Send an interactive CTA button that opens a URL (used for Paystack links).
 * Meta only supports URL buttons inside "cta_url" interactive messages.
 */
export async function sendPaymentLink(
  to: string,
  opts: {
    heading: string
    body: string
    footer?: string
    buttonLabel: string
    url: string
  },
  ctx: SendContext = {},
) {
  const toNum = normaliseNgWhatsApp(to)
  const sandbox = (await getSandboxFlag()) || !hasRealCredentials()

  const preview = `${opts.heading}\n\n${opts.body}\n\n[Button: ${opts.buttonLabel}] → ${opts.url}`

  if (sandbox) {
    await logWhatsAppMessage({
      direction: "outbound",
      toNumber: toNum,
      body: preview,
      kind: "sandbox",
      relatedGroupId: ctx.relatedGroupId,
      relatedCode: ctx.relatedCode,
      payload: { opts, note: "sandbox_mode — payment link not actually sent" },
    })
    return { ok: true, sandbox: true }
  }

  try {
    const data = await sendToGraph({
      to: toNum,
      type: "interactive",
      interactive: {
        type: "cta_url",
        header: { type: "text", text: opts.heading.slice(0, 60) },
        body:   { text: opts.body.slice(0, 1024) },
        footer: opts.footer ? { text: opts.footer.slice(0, 60) } : undefined,
        action: {
          name: "cta_url",
          parameters: { display_text: opts.buttonLabel.slice(0, 20), url: opts.url },
        },
      },
    })
    const waMessageId = data?.messages?.[0]?.id
    await logWhatsAppMessage({
      direction: "outbound",
      toNumber: toNum,
      body: preview,
      kind: "payment_link",
      waMessageId,
      relatedGroupId: ctx.relatedGroupId,
      relatedCode: ctx.relatedCode,
      payload: data,
    })
    return { ok: true, sandbox: false, waMessageId }
  } catch (err) {
    await logWhatsAppMessage({
      direction: "outbound",
      toNumber: toNum,
      body: preview,
      kind: "payment_link",
      relatedGroupId: ctx.relatedGroupId,
      relatedCode: ctx.relatedCode,
      error: err instanceof Error ? err.message : String(err),
    })
    return { ok: false, sandbox: false }
  }
}

/**
 * Verify the HMAC-SHA256 signature Meta attaches to webhook POSTs.
 * In sandbox mode we allow unsigned calls so dev tools (e.g. Postman)
 * can test; in production we enforce signature.
 */
export async function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string | null,
): Promise<boolean> {
  const { appSecret } = envCreds()
  const sandbox = (await getSandboxFlag()) || !hasRealCredentials()
  if (sandbox) return true
  if (!appSecret) return false
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) return false

  const expected = signatureHeader.slice("sha256=".length)
  const crypto = await import("node:crypto")
  const hmac = crypto.createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex")
  // Constant-time compare
  if (expected.length !== hmac.length) return false
  let diff = 0
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ hmac.charCodeAt(i)
  return diff === 0
}

/**
 * Parse an inbound WhatsApp webhook payload into a simple shape the
 * bot brain can reason about. Returns null for non-message events
 * (status updates, delivery receipts, etc.).
 */
export interface InboundMessage {
  waMessageId: string
  from: string           // sender's phone number, already normalised
  text: string           // message text (best-effort for non-text types)
  kind: string           // text | button | interactive | image | etc
  raw: Record<string, unknown>
}

export function parseInbound(payload: Record<string, unknown>): InboundMessage | null {
  try {
    const entry = (payload as any)?.entry?.[0]
    const change = entry?.changes?.[0]
    const value = change?.value
    const msg = value?.messages?.[0]
    if (!msg) return null

    const from = normaliseNgWhatsApp(String(msg.from ?? ""))
    const kind = String(msg.type ?? "text")

    let text = ""
    if (kind === "text") text = String(msg.text?.body ?? "")
    else if (kind === "button") text = String(msg.button?.text ?? "")
    else if (kind === "interactive") {
      text = String(
        msg.interactive?.button_reply?.title ??
        msg.interactive?.list_reply?.title ??
        msg.interactive?.nfm_reply?.response_json ??
        "",
      )
    } else if (kind === "image") text = "[image]"
    else text = `[${kind}]`

    return {
      waMessageId: String(msg.id ?? ""),
      from,
      text,
      kind,
      raw: msg,
    }
  } catch {
    return null
  }
}
