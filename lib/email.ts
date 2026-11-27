import { Resend } from "resend"

// Lazy initialization to avoid build-time errors when RESEND_API_KEY is not set
let _resend: Resend | null = null
function getResend(): Resend {
  if (!_resend) {
    if (!process.env.RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is not configured")
    }
    _resend = new Resend(process.env.RESEND_API_KEY)
  }
  return _resend
}

// Resend requires the sender domain to be verified. Keep the current domain as
// the safe fallback, but allow production to select the exact verified address.
// Preserve the configured sender mailbox while standardizing the inbox display name.
const configuredSender = process.env.RESEND_FROM_EMAIL?.trim() || "noreply@tobixfuoye.com.ng"
const senderAddress = configuredSender.match(/<([^<>]+)>\s*$/)?.[1].trim() || configuredSender
const FROM_EMAIL = `TobixFuoye <${senderAddress}>`
const SUPPORT_EMAIL = process.env.RESEND_REPLY_TO || "support@tobixfuoye.com.ng"
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// ── Brand constants ──────────────────────────────────────────────────────────

const LOGO_URL =
  "https://opfcp7tgdi3reslt.public.blob.vercel-storage.com/hostel-media/1787923981711-1002834394-dmIxWDzCRXfYkPAI0aJxHDDrEtbN24.jpg"
const WHATSAPP_BOT = "2347038352887"
const WHATSAPP_CS = "2349046464184"

function normalizeRecipients(to: string | string[]) {
  const values = (Array.isArray(to) ? to : [to])
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
  return [...new Set(values)]
}

// Minimal HTML-escaping for any dynamic string that gets interpolated raw.
// Prevents broken markup / injection from user-supplied names, messages, etc.
function esc(value: string | number): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

// ── Email Types ─────────────────────────────────────────────────────────────

export type EmailType =
  | "payment_confirmed"
  | "payment_reminder"
  | "roommate_match"
  | "occupant_message"
  | "booking_update"
  | "admin_broadcast"

// ── Email Templates ─────────────────────────────────────────────────────────

function baseTemplate(content: string, preheader?: string) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TobixFuoye</title>
  <!--[if !mso]><!-->
  <style>
    @media (prefers-reduced-motion: no-preference) {
      @keyframes fadeInUp {
        0% { opacity: 0; transform: translateY(12px); }
        100% { opacity: 1; transform: translateY(0); }
      }
      @keyframes glowPulse {
        0%, 100% { box-shadow: 0 0 0 0 rgba(6,182,212,0.45); }
        50% { box-shadow: 0 0 0 8px rgba(6,182,212,0); }
      }
      @keyframes shimmer {
        0% { background-position: -200% 0; }
        100% { background-position: 200% 0; }
      }
      .fade-in { animation: fadeInUp 0.6s ease-out both; }
      .fade-in-delay { animation: fadeInUp 0.6s ease-out 0.15s both; }
      .cta-pulse { animation: glowPulse 2.4s ease-in-out infinite; }
      .brand-shimmer {
        background: linear-gradient(90deg, #06b6d4 0%, #22d3ee 25%, #67e8f9 50%, #22d3ee 75%, #06b6d4 100%);
        background-size: 200% auto;
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        animation: shimmer 3s linear infinite;
      }
    }
  </style>
  <!--<![endif]-->
  ${preheader ? `<span style="display:none;font-size:1px;color:#020617;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${esc(preheader)}</span>` : ""}
</head>
<body style="margin:0;padding:0;background-color:#020617;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Oxygen,Ubuntu,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#020617;background-image:radial-gradient(circle at 50% 0%, rgba(6,182,212,0.12) 0%, rgba(2,6,23,0) 55%);padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:560px;background-color:#0b1220;border-radius:20px;overflow:hidden;border:1px solid #1e293b;">
          <!-- Header -->
          <tr>
            <td style="padding:0;">
              <table role="presentation" width="100%" style="background:linear-gradient(135deg,#0e7490 0%,#0891b2 45%,#06b6d4 100%);">
                <tr>
                  <td style="padding:28px 32px;">
                    <table role="presentation" width="100%">
                      <tr>
                        <td width="52" valign="middle" style="padding-right:14px;">
                          <img src="${LOGO_URL}" width="52" height="52" alt="TobixFuoye" class="fade-in" style="display:block;width:52px;height:52px;border-radius:14px;object-fit:cover;border:2px solid rgba(255,255,255,0.35);" />
                        </td>
                        <td valign="middle">
                          <h1 style="margin:0;color:#fff;font-size:20px;font-weight:700;letter-spacing:-0.01em;">TobixFuoye</h1>
                          <p style="margin:4px 0 0;color:rgba(255,255,255,0.85);font-size:12px;">FUOYE Student Hub</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Content -->
          <tr>
            <td style="padding:32px;" class="fade-in-delay">
              ${content}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:24px 32px 32px;border-top:1px solid #1e293b;">
              <p style="margin:0 0 16px;color:#64748b;font-size:12px;text-align:center;">
                This email was sent by TobixFuoye.<br>
                Visit us at <a href="https://tobixfuoye.com.ng" style="color:#22d3ee;text-decoration:none;">tobixfuoye.com.ng</a>
              </p>
              <table role="presentation" align="center" style="margin:0 auto;">
                <tr>
                  <td style="padding:0 6px;"><a href="https://wa.me/${WHATSAPP_BOT}" style="display:inline-block;background-color:#0f172a;color:#e2e8f0;border:1px solid #334155;padding:9px 14px;border-radius:999px;text-decoration:none;font-size:11px;font-weight:600;">Chat Bot: +${WHATSAPP_BOT.replace(/^234/, "234 ")}</a></td>
                  <td style="padding:0 6px;"><a href="https://wa.me/${WHATSAPP_CS}" style="display:inline-block;background-color:#0f172a;color:#e2e8f0;border:1px solid #334155;padding:9px 14px;border-radius:999px;text-decoration:none;font-size:11px;font-weight:600;">Live Support: +${WHATSAPP_CS.replace(/^234/, "234 ")}</a></td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`
}

// ── Payment Confirmed Email ─────────────────────────────────────────────────

export function paymentConfirmedEmail(data: {
  name: string
  amount: number
  bookingCode: string
  accommodationName: string
  receiptUrl: string
}) {
  const content = `
    <h2 style="margin:0 0 16px;color:#fff;font-size:24px;font-weight:600;">Payment Confirmed! 🎉</h2>
    <p style="margin:0 0 24px;color:#94a3b8;font-size:14px;line-height:1.6;">
      Hi ${esc(data.name)}, your payment has been successfully processed and confirmed.
    </p>

    <table role="presentation" width="100%" style="background-color:#0f172a;border-radius:14px;padding:20px;margin-bottom:24px;border:1px solid #1e293b;">
      <tr>
        <td>
          <p style="margin:0 0 4px;color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:0.04em;">Amount Paid</p>
          <p style="margin:0;color:#34d399;font-size:28px;font-weight:700;">₦${esc(data.amount.toLocaleString())}</p>
        </td>
      </tr>
      <tr>
        <td style="padding-top:16px;">
          <p style="margin:0 0 4px;color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:0.04em;">Booking Code</p>
          <p style="margin:0;color:#22d3ee;font-size:18px;font-weight:600;font-family:monospace;">${esc(data.bookingCode)}</p>
        </td>
      </tr>
      <tr>
        <td style="padding-top:16px;">
          <p style="margin:0 0 4px;color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:0.04em;">Accommodation</p>
          <p style="margin:0;color:#fff;font-size:14px;">${esc(data.accommodationName)}</p>
        </td>
      </tr>
    </table>

    <p style="margin:0 0 24px;color:#94a3b8;font-size:14px;line-height:1.6;">
      Your funds are held securely in Tobix escrow until you inspect and approve the apartment.
    </p>

    <table role="presentation" width="100%">
      <tr>
        <td align="center">
          <a href="${data.receiptUrl}" class="cta-pulse" style="display:inline-block;background:linear-gradient(135deg,#0891b2,#06b6d4);color:#fff;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px;">
            View Booking Status
          </a>
        </td>
      </tr>
    </table>
  `
  return baseTemplate(content, `Payment of ₦${data.amount.toLocaleString()} confirmed for ${data.accommodationName}`)
}

// ── Payment Reminder Email ──────────────────────────────────────────────────

export function paymentReminderEmail(data: {
  name: string
  outstanding: number
  bookingCode: string
  accommodationName: string
  paymentUrl: string
}) {
  const content = `
    <h2 style="margin:0 0 16px;color:#fff;font-size:24px;font-weight:600;">Payment Reminder</h2>
    <p style="margin:0 0 24px;color:#94a3b8;font-size:14px;line-height:1.6;">
      Hi ${esc(data.name)}, you have an outstanding balance on your booking.
    </p>

    <table role="presentation" width="100%" style="background-color:#0f172a;border-radius:14px;padding:20px;margin-bottom:24px;border:1px solid #1e293b;">
      <tr>
        <td>
          <p style="margin:0 0 4px;color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:0.04em;">Outstanding Balance</p>
          <p style="margin:0;color:#f59e0b;font-size:28px;font-weight:700;">₦${esc(data.outstanding.toLocaleString())}</p>
        </td>
      </tr>
      <tr>
        <td style="padding-top:16px;">
          <p style="margin:0 0 4px;color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:0.04em;">Booking</p>
          <p style="margin:0;color:#fff;font-size:14px;">${esc(data.accommodationName)}</p>
          <p style="margin:4px 0 0;color:#22d3ee;font-size:12px;font-family:monospace;">${esc(data.bookingCode)}</p>
        </td>
      </tr>
    </table>

    <p style="margin:0 0 24px;color:#94a3b8;font-size:14px;line-height:1.6;">
      Complete your payment to secure your accommodation spot.
    </p>

    <table role="presentation" width="100%">
      <tr>
        <td align="center">
          <a href="${data.paymentUrl}" class="cta-pulse" style="display:inline-block;background:linear-gradient(135deg,#0891b2,#06b6d4);color:#fff;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px;">
            Complete Payment
          </a>
        </td>
      </tr>
    </table>
  `
  return baseTemplate(content, `₦${data.outstanding.toLocaleString()} outstanding on your booking`)
}

// ── Roommate Match Email ─────────────────────────────────────────────────────

export function roommateMatchEmail(data: {
  name: string
  matchName: string
  matchLevel?: string
  matchFaculty?: string
  accommodationName: string
  bookingUrl: string
}) {
  const content = `
    <h2 style="margin:0 0 16px;color:#fff;font-size:24px;font-weight:600;">Roommate Match Found! 🤝</h2>
    <p style="margin:0 0 24px;color:#94a3b8;font-size:14px;line-height:1.6;">
      Hi ${esc(data.name)}, great news! Someone wants to be your roommate.
    </p>

    <table role="presentation" width="100%" style="background-color:#0f172a;border-radius:14px;padding:20px;margin-bottom:24px;border:1px solid #1e293b;">
      <tr>
        <td>
          <p style="margin:0 0 4px;color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:0.04em;">Potential Roommate</p>
          <p style="margin:0;color:#fff;font-size:18px;font-weight:600;">${esc(data.matchName)}</p>
          ${data.matchLevel || data.matchFaculty ? `
            <p style="margin:8px 0 0;color:#94a3b8;font-size:13px;">
              ${esc(data.matchLevel ?? "")}${data.matchLevel && data.matchFaculty ? " • " : ""}${esc(data.matchFaculty ?? "")}
            </p>
          ` : ""}
        </td>
      </tr>
      <tr>
        <td style="padding-top:16px;">
          <p style="margin:0 0 4px;color:#64748b;font-size:12px;text-transform:uppercase;letter-spacing:0.04em;">Accommodation</p>
          <p style="margin:0;color:#fff;font-size:14px;">${esc(data.accommodationName)}</p>
        </td>
      </tr>
    </table>

    <p style="margin:0 0 24px;color:#94a3b8;font-size:14px;line-height:1.6;">
      Visit your booking page to accept or decline the merge request. You can also chat with them before deciding.
    </p>

    <table role="presentation" width="100%">
      <tr>
        <td align="center">
          <a href="${data.bookingUrl}" class="cta-pulse" style="display:inline-block;background:linear-gradient(135deg,#7c3aed,#8b5cf6);color:#fff;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px;">
            View Match Request
          </a>
        </td>
      </tr>
    </table>
  `
  return baseTemplate(content, `${data.matchName} wants to be your roommate at ${data.accommodationName}`)
}

// ── Occupant Message Email ──────────────────────────────────────────────────

export function occupantMessageEmail(data: {
  recipientName: string
  senderName: string
  messagePreview: string
  bookingCode: string
  chatUrl: string
}) {
  const preview = data.messagePreview.length > 150 ? data.messagePreview.slice(0, 150) + "..." : data.messagePreview
  const content = `
    <h2 style="margin:0 0 16px;color:#fff;font-size:24px;font-weight:600;">New Message from Roommate 💬</h2>
    <p style="margin:0 0 24px;color:#94a3b8;font-size:14px;line-height:1.6;">
      Hi ${esc(data.recipientName)}, you have a new message from your roommate.
    </p>

    <table role="presentation" width="100%" style="background-color:#0f172a;border-radius:14px;padding:20px;margin-bottom:24px;border:1px solid #1e293b;border-left:3px solid #06b6d4;">
      <tr>
        <td>
          <p style="margin:0 0 8px;color:#22d3ee;font-size:14px;font-weight:600;">${esc(data.senderName)}</p>
          <p style="margin:0;color:#fff;font-size:14px;line-height:1.5;font-style:italic;">
            "${esc(preview)}"
          </p>
        </td>
      </tr>
    </table>

    <table role="presentation" width="100%">
      <tr>
        <td align="center">
          <a href="${data.chatUrl}" class="cta-pulse" style="display:inline-block;background:linear-gradient(135deg,#0891b2,#06b6d4);color:#fff;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px;">
            Reply to Message
          </a>
        </td>
      </tr>
    </table>
  `
  return baseTemplate(content, `${data.senderName}: "${data.messagePreview.slice(0, 50)}..."`)
}

// ── Booking Update Email ────────────────────────────────────────────────────

export function bookingUpdateEmail(data: {
  name: string
  title: string
  message: string
  bookingCode: string
  bookingUrl: string
}) {
  const content = `
    <h2 style="margin:0 0 16px;color:#fff;font-size:24px;font-weight:600;">${esc(data.title)}</h2>
    <p style="margin:0 0 24px;color:#94a3b8;font-size:14px;line-height:1.6;">
      Hi ${esc(data.name)},
    </p>

    <div style="background-color:#0f172a;border-radius:14px;padding:20px;margin-bottom:24px;border:1px solid #1e293b;">
      <p style="margin:0;color:#fff;font-size:14px;line-height:1.6;">${esc(data.message)}</p>
    </div>

    <p style="margin:0 0 8px;color:#64748b;font-size:12px;">Booking Code: <span style="color:#22d3ee;font-family:monospace;">${esc(data.bookingCode)}</span></p>

    <table role="presentation" width="100%" style="margin-top:24px;">
      <tr>
        <td align="center">
          <a href="${data.bookingUrl}" class="cta-pulse" style="display:inline-block;background:linear-gradient(135deg,#0891b2,#06b6d4);color:#fff;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px;">
            View Booking
          </a>
        </td>
      </tr>
    </table>
  `
  return baseTemplate(content, data.message.slice(0, 100))
}

// ── New Post Notification Email ─────────────────────────────────────────────

export function newPostNotificationEmail(data: {
  recipientName: string
  postTitle: string
  postExcerpt: string
  postCategory: string
  postUrl: string
  coverImageUrl?: string | null
}) {
  const categoryColors: Record<string, string> = {
    admission: "#10b981",
    accommodation: "#06b6d4",
    jamb: "#f59e0b",
    career: "#8b5cf6",
    campus: "#ec4899",
    general: "#64748b",
  }
  const categoryColor = categoryColors[data.postCategory] ?? "#64748b"

  const content = `
    <p style="margin:0 0 16px;color:#94a3b8;font-size:14px;">Hi ${esc(data.recipientName)},</p>

    <p style="margin:0 0 20px;color:#fff;font-size:15px;line-height:1.5;">
      We just published a new post on Talk to Tobix that we think you will find useful:
    </p>

    ${data.coverImageUrl ? `
    <div style="margin:0 0 20px;border-radius:14px;overflow:hidden;border:1px solid #1e293b;">
      <img src="${data.coverImageUrl}" alt="${esc(data.postTitle)}" style="width:100%;height:auto;display:block;" />
    </div>
    ` : ""}

    <div style="background-color:#0f172a;border-radius:14px;padding:20px;margin-bottom:24px;border-left:4px solid ${categoryColor};border:1px solid #1e293b;border-left-width:4px;border-left-color:${categoryColor};">
      <span style="display:inline-block;background-color:${categoryColor}22;color:${categoryColor};padding:4px 10px;border-radius:6px;font-size:11px;font-weight:600;text-transform:uppercase;margin-bottom:12px;">
        ${esc(data.postCategory)}
      </span>
      <h2 style="margin:0 0 12px;color:#fff;font-size:20px;font-weight:600;line-height:1.3;">
        ${esc(data.postTitle)}
      </h2>
      <p style="margin:0;color:#94a3b8;font-size:14px;line-height:1.6;">
        ${esc(data.postExcerpt)}
      </p>
    </div>

    <table role="presentation" width="100%" style="margin-top:24px;">
      <tr>
        <td align="center">
          <a href="${data.postUrl}" class="cta-pulse" style="display:inline-block;background:linear-gradient(135deg,#0891b2,#06b6d4);color:#fff;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px;">
            Read Full Post
          </a>
        </td>
      </tr>
    </table>

    <p style="margin:24px 0 0;color:#64748b;font-size:12px;text-align:center;">
      Stay informed with the latest FUOYE news, admission tips, and student resources.
    </p>
  `
  return baseTemplate(content, data.postExcerpt.slice(0, 100))
}

// ── New Accommodation Notification Email ─────────────────────────────────────

export function newAccommodationNotificationEmail(data: {
  recipientName: string
  accommodationName: string
  location: string
  accommodationType: string
  minPrice: number
  maxPrice: number
  roomsAvailable: number
  amenities: string[]
  description?: string | null
  imageUrl?: string | null
  accommodationUrl: string
}) {
  const price = data.minPrice === data.maxPrice
    ? `₦${data.minPrice.toLocaleString()}`
    : `₦${data.minPrice.toLocaleString()} – ₦${data.maxPrice.toLocaleString()}`
  const content = `
    <p style="margin:0 0 16px;color:#94a3b8;font-size:14px;">Hi ${esc(data.recipientName)},</p>
    <p style="margin:0 0 20px;color:#fff;font-size:15px;line-height:1.5;">A new student accommodation is now available on Tobix Tech.</p>
    ${data.imageUrl ? `<div style="margin:0 0 20px;border-radius:14px;overflow:hidden;border:1px solid #1e293b;"><img src="${data.imageUrl}" alt="${esc(data.accommodationName)}" style="width:100%;height:220px;object-fit:cover;display:block;" /></div>` : ""}
    <div style="background:#0f172a;border-radius:14px;padding:20px;margin-bottom:24px;border:1px solid #1e293b;border-top:3px solid #06b6d4;">
      <p style="margin:0 0 8px;color:#22d3ee;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;">New hostel listing</p>
      <h2 style="margin:0 0 12px;color:#fff;font-size:21px;line-height:1.3;">${esc(data.accommodationName)}</h2>
      <p style="margin:0 0 8px;color:#cbd5e1;font-size:14px;">${esc(data.location)} · ${esc(data.accommodationType)}</p>
      <p style="margin:0 0 12px;color:#22d3ee;font-size:22px;font-weight:700;">${esc(price)}<span style="color:#64748b;font-size:12px;font-weight:400;"> / session</span></p>
      <p style="margin:0 0 12px;color:#94a3b8;font-size:13px;">${esc(data.roomsAvailable)} room${data.roomsAvailable === 1 ? "" : "s"} available${data.amenities.length ? ` · ${esc(data.amenities.slice(0, 4).join(" · "))}` : ""}</p>
      ${data.description ? `<p style="margin:0;color:#94a3b8;font-size:13px;line-height:1.6;">${esc(data.description.slice(0, 220))}</p>` : ""}
    </div>
    <table role="presentation" width="100%"><tr><td align="center"><a href="${data.accommodationUrl}" class="cta-pulse" style="display:inline-block;background:linear-gradient(135deg,#22d3ee,#06b6d4);color:#082f49;padding:14px 28px;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px;">View Accommodation</a></td></tr></table>
  `
  return baseTemplate(content, `New hostel available: ${data.accommodationName} in ${data.location}`)
}

// ── Admin Broadcast Email ───────────────────────────────────────────────────

export function adminBroadcastEmail(data: {
  recipientName: string
  subject: string
  htmlContent: string
  unsubscribeToken?: string
}) {
  const content = `
    <p style="margin:0 0 16px;color:#94a3b8;font-size:14px;">Hi ${esc(data.recipientName)},</p>
    <div style="color:#fff;font-size:14px;line-height:1.6;">
      ${data.htmlContent}
    </div>
    ${data.unsubscribeToken ? `<p style="margin:24px 0 0;font-size:12px;"><a href="https://tobixfuoye.com.ng/api/email/unsubscribe?token=${encodeURIComponent(data.unsubscribeToken)}" style="color:#67e8f9;">Unsubscribe from optional updates</a></p>` : ""}
  `
  return baseTemplate(content)
}

// ── Send Email Function ─────────────────────────────────────────────────────

export async function sendEmail(params: {
  to: string | string[]
  subject: string
  html: string
  replyTo?: string
  idempotencyKey?: string
}) {
  if (!process.env.RESEND_API_KEY) {
    console.error("[email] RESEND_API_KEY not set")
    return { ok: false, error: "Email not configured" }
  }

  const recipients = normalizeRecipients(params.to)
  if (recipients.length === 0 || recipients.some((email) => !EMAIL_RE.test(email))) {
    console.error("[email] Invalid recipient list", { count: recipients.length })
    return { ok: false, error: "Invalid recipient email address" }
  }
  const replyTo = params.replyTo?.trim() || SUPPORT_EMAIL
  if (!EMAIL_RE.test(replyTo)) {
    console.error("[email] Invalid reply-to address")
    return { ok: false, error: "Invalid reply-to email address" }
  }
  if (!params.subject.trim() || !params.html.trim()) {
    return { ok: false, error: "Email subject and content are required" }
  }

  try {
    const { data, error } = await getResend().emails.send({
      from: FROM_EMAIL,
      to: recipients,
      subject: params.subject.trim(),
      html: params.html,
      replyTo,
    }, params.idempotencyKey ? {idempotencyKey:params.idempotencyKey} : undefined)

    if (error) {
      console.error("[email] Resend error:", error)
      return { ok: false, error: error.message }
    }

    return { ok: true, id: data?.id }
  } catch (err) {
    console.error("[email] Failed to send:", err)
    return { ok: false, error: "Failed to send email" }
  }
}

// ── Convenience Functions ───────────────────────────────────────────────────

export async function sendPaymentConfirmation(
  email: string,
  data: Parameters<typeof paymentConfirmedEmail>[0]
) {
  return sendEmail({
    to: email,
    subject: `Payment Confirmed - ${data.bookingCode}`,
    html: paymentConfirmedEmail(data),
  })
}

export async function sendPaymentReminder(
  email: string,
  data: Parameters<typeof paymentReminderEmail>[0]
) {
  return sendEmail({
    to: email,
    subject: `Payment Reminder - ${data.bookingCode}`,
    html: paymentReminderEmail(data),
  })
}

export async function sendRoommateMatch(
  email: string,
  data: Parameters<typeof roommateMatchEmail>[0]
) {
  return sendEmail({
    to: email,
    subject: `Roommate Match Found - ${data.accommodationName}`,
    html: roommateMatchEmail(data),
  })
}

export async function sendOccupantMessage(
  email: string,
  data: Parameters<typeof occupantMessageEmail>[0]
) {
  return sendEmail({
    to: email,
    subject: `New message from ${data.senderName}`,
    html: occupantMessageEmail(data),
  })
}

export async function sendBookingUpdate(
  email: string,
  data: Parameters<typeof bookingUpdateEmail>[0]
) {
  return sendEmail({
    to: email,
    subject: data.title,
    html: bookingUpdateEmail(data),
  })
}

export async function sendPostNotification(
  email: string,
  data: Parameters<typeof newPostNotificationEmail>[0]
) {
  return sendEmail({
    to: email,
    subject: `New Post: ${data.postTitle}`,
    html: newPostNotificationEmail(data),
  })
}

export async function sendAccommodationNotification(
  email: string,
  data: Parameters<typeof newAccommodationNotificationEmail>[0]
) {
  return sendEmail({
    to: email,
    subject: `New hostel available: ${data.accommodationName}`,
    html: newAccommodationNotificationEmail(data),
  })
}

export async function sendAdminBroadcast(
  recipients: { email: string; name: string; unsubscribeToken?: string }[],
  subject: string,
  htmlContent: string
) {
  const results = await Promise.all(
    recipients.map((r) =>
      sendEmail({
        to: r.email,
        subject,
        html: adminBroadcastEmail({
          recipientName: r.name,
          subject,
          htmlContent,
          unsubscribeToken: r.unsubscribeToken,
        }),
      })
    )
  )
  return {
    sent: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok).length,
  }
}
