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
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || "Tobix Technology <noreply@tobixfuoye.com.ng>"
const SUPPORT_EMAIL = process.env.RESEND_REPLY_TO || "support@tobixfuoye.com.ng"
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Brand constants shared by every transactional and campaign email.
const LOGO_URL = "https://opfcp7tgdi3reslt.public.blob.vercel-storage.com/hostel-media/1787923981711-1002834394-dmIxWDzCRXfYkPAI0aJxHDDrEtbN24.jpg"
const WHATSAPP_BOT = "2347038352887"
const WHATSAPP_CS = "2349046464184"

// Escape dynamic values before inserting them into email HTML.
function esc(value: string | number): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function normalizeRecipients(to: string | string[]) {
  const values = (Array.isArray(to) ? to : [to])
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
  return [...new Set(values)]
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
  <title>Tobix Technology</title>
  ${preheader ? `<span style="display:none;font-size:1px;color:#fff;max-height:0;overflow:hidden;">${esc(preheader)}</span>` : ""}
</head>
<body style="margin:0;padding:0;background-color:#0f172a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Oxygen,Ubuntu,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0f172a;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:560px;background-color:#1e293b;border-radius:16px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#0891b2 0%,#06b6d4 100%);padding:24px 32px;">
              <table role="presentation" width="100%">
                <tr>
                  <td>
                          <img src="${LOGO_URL}" width="52" height="52" alt="Tobix Technology" style="display:block;width:52px;height:52px;border-radius:14px;object-fit:cover;border:2px solid rgba(255,255,255,0.35);" />
                        </td>
                        <td valign="middle">
                          <h1 style="margin:0;color:#fff;font-size:20px;font-weight:700;">Tobix Technology</h1>
                          <p style="margin:4px 0 0;color:rgba(255,255,255,0.85);font-size:12px;">FUOYE Student Accommodation</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Content -->
          <tr>
            <td style="padding:32px;">
              ${content}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:24px 32px;border-top:1px solid #334155;">
              <p style="margin:0;color:#64748b;font-size:12px;text-align:center;">
                This email was sent by Tobix Technology.<br>
                Visit us at <a href="https://tobixfuoye.com.ng" style="color:#06b6d4;text-decoration:none;">tobixfuoye.com.ng</a>
              </p>
              <table role="presentation" align="center" style="margin:16px auto 0;">
                <tr>
                  <td style="padding:0 6px;"><a href="https://wa.me/${WHATSAPP_BOT}" style="display:inline-block;background-color:#0f172a;color:#e2e8f0;border:1px solid #334155;padding:9px 14px;border-radius:999px;text-decoration:none;font-size:11px;font-weight:600;">Chat Bot: +${WHATSAPP_BOT}</a></td>
                  <td style="padding:0 6px;"><a href="https://wa.me/${WHATSAPP_CS}" style="display:inline-block;background-color:#0f172a;color:#e2e8f0;border:1px solid #334155;padding:9px 14px;border-radius:999px;text-decoration:none;font-size:11px;font-weight:600;">Live Support: +${WHATSAPP_CS}</a></td>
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
    <h2 style="margin:0 0 16px;color:#fff;font-size:24px;font-weight:600;">Payment Confirmed!</h2>
    <p style="margin:0 0 24px;color:#94a3b8;font-size:14px;line-height:1.6;">
      Hi ${data.name}, your payment has been successfully processed and confirmed.
    </p>
    
    <table role="presentation" width="100%" style="background-color:#0f172a;border-radius:12px;padding:20px;margin-bottom:24px;">
      <tr>
        <td>
          <p style="margin:0 0 4px;color:#64748b;font-size:12px;text-transform:uppercase;">Amount Paid</p>
          <p style="margin:0;color:#10b981;font-size:28px;font-weight:700;">₦${data.amount.toLocaleString()}</p>
        </td>
      </tr>
      <tr>
        <td style="padding-top:16px;">
          <p style="margin:0 0 4px;color:#64748b;font-size:12px;text-transform:uppercase;">Booking Code</p>
          <p style="margin:0;color:#06b6d4;font-size:18px;font-weight:600;font-family:monospace;">${data.bookingCode}</p>
        </td>
      </tr>
      <tr>
        <td style="padding-top:16px;">
          <p style="margin:0 0 4px;color:#64748b;font-size:12px;text-transform:uppercase;">Accommodation</p>
          <p style="margin:0;color:#fff;font-size:14px;">${data.accommodationName}</p>
        </td>
      </tr>
    </table>
    
    <p style="margin:0 0 24px;color:#94a3b8;font-size:14px;line-height:1.6;">
      Your funds are held securely in Tobix escrow until you inspect and approve the apartment.
    </p>
    
    <table role="presentation" width="100%">
      <tr>
        <td align="center">
          <a href="${data.receiptUrl}" style="display:inline-block;background-color:#06b6d4;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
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
      Hi ${data.name}, you have an outstanding balance on your booking.
    </p>
    
    <table role="presentation" width="100%" style="background-color:#0f172a;border-radius:12px;padding:20px;margin-bottom:24px;">
      <tr>
        <td>
          <p style="margin:0 0 4px;color:#64748b;font-size:12px;text-transform:uppercase;">Outstanding Balance</p>
          <p style="margin:0;color:#f59e0b;font-size:28px;font-weight:700;">₦${data.outstanding.toLocaleString()}</p>
        </td>
      </tr>
      <tr>
        <td style="padding-top:16px;">
          <p style="margin:0 0 4px;color:#64748b;font-size:12px;text-transform:uppercase;">Booking</p>
          <p style="margin:0;color:#fff;font-size:14px;">${data.accommodationName}</p>
          <p style="margin:4px 0 0;color:#06b6d4;font-size:12px;font-family:monospace;">${data.bookingCode}</p>
        </td>
      </tr>
    </table>
    
    <p style="margin:0 0 24px;color:#94a3b8;font-size:14px;line-height:1.6;">
      Complete your payment to secure your accommodation spot.
    </p>
    
    <table role="presentation" width="100%">
      <tr>
        <td align="center">
          <a href="${data.paymentUrl}" style="display:inline-block;background-color:#06b6d4;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
            Complete Payment
          </a>
        </td>
      </tr>
    </table>
  `
  return baseTemplate(content, `₦${data.outstanding.toLocaleString()} outstanding on your booking`)
}

// ── Roommate Match Email ──────────────────────────────���─────────────────────

export function roommateMatchEmail(data: {
  name: string
  matchName: string
  matchLevel?: string
  matchFaculty?: string
  accommodationName: string
  bookingUrl: string
}) {
  const content = `
    <h2 style="margin:0 0 16px;color:#fff;font-size:24px;font-weight:600;">Roommate Match Found!</h2>
    <p style="margin:0 0 24px;color:#94a3b8;font-size:14px;line-height:1.6;">
      Hi ${data.name}, great news! Someone wants to be your roommate.
    </p>
    
    <table role="presentation" width="100%" style="background-color:#0f172a;border-radius:12px;padding:20px;margin-bottom:24px;">
      <tr>
        <td>
          <p style="margin:0 0 4px;color:#64748b;font-size:12px;text-transform:uppercase;">Potential Roommate</p>
          <p style="margin:0;color:#fff;font-size:18px;font-weight:600;">${data.matchName}</p>
          ${data.matchLevel || data.matchFaculty ? `
            <p style="margin:8px 0 0;color:#94a3b8;font-size:13px;">
              ${data.matchLevel ?? ""}${data.matchLevel && data.matchFaculty ? " • " : ""}${data.matchFaculty ?? ""}
            </p>
          ` : ""}
        </td>
      </tr>
      <tr>
        <td style="padding-top:16px;">
          <p style="margin:0 0 4px;color:#64748b;font-size:12px;text-transform:uppercase;">Accommodation</p>
          <p style="margin:0;color:#fff;font-size:14px;">${data.accommodationName}</p>
        </td>
      </tr>
    </table>
    
    <p style="margin:0 0 24px;color:#94a3b8;font-size:14px;line-height:1.6;">
      Visit your booking page to accept or decline the merge request. You can also chat with them before deciding.
    </p>
    
    <table role="presentation" width="100%">
      <tr>
        <td align="center">
          <a href="${data.bookingUrl}" style="display:inline-block;background-color:#8b5cf6;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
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
  const content = `
    <h2 style="margin:0 0 16px;color:#fff;font-size:24px;font-weight:600;">New Message from Roommate</h2>
    <p style="margin:0 0 24px;color:#94a3b8;font-size:14px;line-height:1.6;">
      Hi ${data.recipientName}, you have a new message from your roommate.
    </p>
    
    <table role="presentation" width="100%" style="background-color:#0f172a;border-radius:12px;padding:20px;margin-bottom:24px;">
      <tr>
        <td>
          <p style="margin:0 0 8px;color:#06b6d4;font-size:14px;font-weight:600;">${data.senderName}</p>
          <p style="margin:0;color:#fff;font-size:14px;line-height:1.5;font-style:italic;">
            "${data.messagePreview.length > 150 ? data.messagePreview.slice(0, 150) + "..." : data.messagePreview}"
          </p>
        </td>
      </tr>
    </table>
    
    <table role="presentation" width="100%">
      <tr>
        <td align="center">
          <a href="${data.chatUrl}" style="display:inline-block;background-color:#06b6d4;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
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
    <h2 style="margin:0 0 16px;color:#fff;font-size:24px;font-weight:600;">${data.title}</h2>
    <p style="margin:0 0 24px;color:#94a3b8;font-size:14px;line-height:1.6;">
      Hi ${data.name},
    </p>
    
    <div style="background-color:#0f172a;border-radius:12px;padding:20px;margin-bottom:24px;">
      <p style="margin:0;color:#fff;font-size:14px;line-height:1.6;">${data.message}</p>
    </div>
    
    <p style="margin:0 0 8px;color:#64748b;font-size:12px;">Booking Code: <span style="color:#06b6d4;font-family:monospace;">${data.bookingCode}</span></p>
    
    <table role="presentation" width="100%" style="margin-top:24px;">
      <tr>
        <td align="center">
          <a href="${data.bookingUrl}" style="display:inline-block;background-color:#06b6d4;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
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
    <p style="margin:0 0 16px;color:#94a3b8;font-size:14px;">Hi ${data.recipientName},</p>
    
    <p style="margin:0 0 20px;color:#fff;font-size:15px;line-height:1.5;">
      We just published a new post on Talk to Tobix that we think you will find useful:
    </p>
    
    ${data.coverImageUrl ? `
    <div style="margin:0 0 20px;border-radius:12px;overflow:hidden;">
      <img src="${data.coverImageUrl}" alt="${data.postTitle}" style="width:100%;height:auto;display:block;" />
    </div>
    ` : ""}
    
    <div style="background-color:#0f172a;border-radius:12px;padding:20px;margin-bottom:24px;border-left:4px solid ${categoryColor};">
      <span style="display:inline-block;background-color:${categoryColor}22;color:${categoryColor};padding:4px 10px;border-radius:4px;font-size:11px;font-weight:600;text-transform:uppercase;margin-bottom:12px;">
        ${data.postCategory}
      </span>
      <h2 style="margin:0 0 12px;color:#fff;font-size:20px;font-weight:600;line-height:1.3;">
        ${data.postTitle}
      </h2>
      <p style="margin:0;color:#94a3b8;font-size:14px;line-height:1.6;">
        ${data.postExcerpt}
      </p>
    </div>
    
    <table role="presentation" width="100%" style="margin-top:24px;">
      <tr>
        <td align="center">
          <a href="${data.postUrl}" style="display:inline-block;background-color:#06b6d4;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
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
    <p style="margin:0 0 16px;color:#94a3b8;font-size:14px;">Hi ${data.recipientName},</p>
    <p style="margin:0 0 20px;color:#fff;font-size:15px;line-height:1.5;">A new student accommodation is now available on Tobix Tech.</p>
    ${data.imageUrl ? `<div style="margin:0 0 20px;border-radius:12px;overflow:hidden;"><img src="${data.imageUrl}" alt="${data.accommodationName}" style="width:100%;height:220px;object-fit:cover;display:block;" /></div>` : ""}
    <div style="background:#0f172a;border-radius:12px;padding:20px;margin-bottom:24px;border-top:3px solid #06b6d4;">
      <p style="margin:0 0 8px;color:#06b6d4;font-size:11px;font-weight:700;text-transform:uppercase;">New hostel listing</p>
      <h2 style="margin:0 0 12px;color:#fff;font-size:21px;line-height:1.3;">${data.accommodationName}</h2>
      <p style="margin:0 0 8px;color:#cbd5e1;font-size:14px;">${data.location} · ${data.accommodationType}</p>
      <p style="margin:0 0 12px;color:#22d3ee;font-size:22px;font-weight:700;">${price}<span style="color:#64748b;font-size:12px;font-weight:400;"> / session</span></p>
      <p style="margin:0 0 12px;color:#94a3b8;font-size:13px;">${data.roomsAvailable} room${data.roomsAvailable === 1 ? "" : "s"} available${data.amenities.length ? ` · ${data.amenities.slice(0, 4).join(" · ")}` : ""}</p>
      ${data.description ? `<p style="margin:0;color:#94a3b8;font-size:13px;line-height:1.6;">${data.description.slice(0, 220)}</p>` : ""}
    </div>
    <table role="presentation" width="100%"><tr><td align="center"><a href="${data.accommodationUrl}" style="display:inline-block;background:#06b6d4;color:#082f49;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;">View Accommodation</a></td></tr></table>
  `
  return baseTemplate(content, `New hostel available: ${data.accommodationName} in ${data.location}`)
}

// ── Admin Broadcast Email ───────────────────────────────────────────────────

export function adminBroadcastEmail(data: {
  recipientName: string
  subject: string
  htmlContent: string
}) {
  const content = `
    <p style="margin:0 0 16px;color:#94a3b8;font-size:14px;">Hi ${esc(data.recipientName)},</p>
    <div style="color:#fff;font-size:14px;line-height:1.6;">
      ${data.htmlContent}
    </div>
  `
  return baseTemplate(content)
}

// ── Send Email Function ─────────────────────────────────────────────────────

export async function sendEmail(params: {
  to: string | string[]
  subject: string
  html: string
  replyTo?: string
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
    })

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
  recipients: { email: string; name: string }[],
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
        }),
      })
    )
  )
  return {
    sent: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok).length,
  }
}
