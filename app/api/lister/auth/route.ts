import { NextRequest } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { sendEmail } from "@/lib/email"
import { hashPin, verifyPin, isValidPin, isValidEmail, normaliseEmail } from "@/lib/lister-auth"

/**
 * Lister email + PIN auth, layered on top of the existing partner_token.
 *
 *  action="check"  { email }            → does this email have an account/PIN yet?
 *  action="set"    { email, pin, token} → first-time: set PIN, bind partner_token
 *  action="login"  { email, pin }       → verify PIN, return partner_token
 *
 * On success we return the partner_token the dashboard already uses to load
 * applications, so this slots into the current system without rewrites.
 */

export async function POST(req: NextRequest) {
  const payload = await req.json().catch(() => ({}))
  const action = payload.action as string
  const email = isValidEmail(payload.email) ? normaliseEmail(payload.email) : null

  if (!email) return Response.json({ error: "Enter a valid email" }, { status: 400 })

  const db = createServiceClient()

  // Resolve the partner_token for this email from their applications.
  const { data: apps } = await db
    .from("hostel_applications")
    .select("partner_token, applicant_name, applicant_phone")
    .ilike("applicant_email", email)
    .order("created_at", { ascending: false })

  const appToken = apps?.find((a) => a.partner_token)?.partner_token ?? null
  const listerName = apps?.[0]?.applicant_name ?? null
  const listerPhone = apps?.[0]?.applicant_phone ?? null

  const { data: account } = await db
    .from("lister_accounts")
    .select("*")
    .eq("email", email)
    .maybeSingle()

  // ── CHECK ────────────────────────────────────────────────────────────────
  if (action === "check") {
    if (!apps || apps.length === 0) {
      return Response.json({
        exists: false,
        error: "No hostel listing found for this email. Submit a hostel first.",
      })
    }
    return Response.json({ exists: true, hasPin: Boolean(account?.pin_hash) })
  }

  // ── SET PIN (first time) ───────────────────────────────────────────────────
  if (action === "set") {
    if (!isValidPin(payload.pin)) {
      return Response.json({ error: "PIN must be 4–6 digits" }, { status: 400 })
    }
    if (account?.pin_hash) {
      return Response.json({ error: "A PIN already exists. Please log in." }, { status: 409 })
    }
    if (!appToken) {
      return Response.json({ error: "No listing found for this email." }, { status: 404 })
    }

    const pin_hash = hashPin(payload.pin)
    if (account) {
      await db
        .from("lister_accounts")
        .update({ pin_hash, partner_token: appToken, name: listerName, phone: listerPhone, last_login_at: new Date().toISOString() })
        .eq("id", account.id)
    } else {
      await db.from("lister_accounts").insert({
        email,
        pin_hash,
        partner_token: appToken,
        name: listerName,
        phone: listerPhone,
        email_verified: true,
        last_login_at: new Date().toISOString(),
      })
    }

    sendEmail({
      to: email,
      subject: "Your Tobix lister account is ready",
      html: `<p>Hi ${listerName || "there"},</p>
        <p>Your Tobix lister account has been secured with a PIN. You can now log in to manage your hostel and chat with interested students.</p>
        <p>Dashboard: <a href="https://tobixfuoye.com.ng/partner/dashboard">tobixfuoye.com.ng/partner/dashboard</a></p>
        <p>Never share your PIN. Tobix will never ask for it.</p>
        <p>— Tobix</p>`,
    }).catch(() => {})

    return Response.json({ ok: true, token: appToken, name: listerName })
  }

  // ── LOGIN ──────────────────────────────────────────────────────────────────
  if (action === "login") {
    if (!account?.pin_hash) {
      return Response.json({ error: "No PIN set for this email. Set one first." }, { status: 404 })
    }
    if (!isValidPin(payload.pin) || !verifyPin(payload.pin, account.pin_hash)) {
      return Response.json({ error: "Incorrect PIN" }, { status: 401 })
    }

    const token = account.partner_token ?? appToken
    await db
      .from("lister_accounts")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", account.id)

    return Response.json({ ok: true, token, name: account.name ?? listerName })
  }

  return Response.json({ error: "Unknown action" }, { status: 400 })
}
