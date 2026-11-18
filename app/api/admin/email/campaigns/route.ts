import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createServerClient } from "@supabase/ssr"
import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { sendEmail } from "@/lib/email"

const MAX_RECIPIENTS = 2000
const MAX_CAMPAIGNS_PER_HOUR = 10
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://tobixfuoye.com.ng"

async function requireAdmin(req: NextRequest) {
  let response = NextResponse.next({ request: req })
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { getAll: () => req.cookies.getAll(), setAll: (items) => { items.forEach(({ name, value }) => req.cookies.set(name, value)); response = NextResponse.next({ request: req }); items.forEach(({ name, value, options }) => response.cookies.set(name, value, options)) } },
  })
  const { data: { user } } = await supabase.auth.getUser()
  return hasTrustedAdminRole(user) ? user : null
}

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : ""
}

function campaignHtml(input: { recipientName: string; subject: string; preheader: string; headline: string; body: string; ctaLabel: string; ctaUrl: string; unsubscribeToken: string }) {
  const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] || c))
  const paragraphs = esc(input.body).split(/\n+/).filter(Boolean).map((p) => `<p style="margin:0 0 16px;color:#cbd5e1;font-size:15px;line-height:1.7;">${p}</p>`).join("")
  return `<!doctype html><html><body style="margin:0;background:#07111f;font-family:Arial,sans-serif;color:#fff"><div style="max-width:600px;margin:0 auto;padding:28px 16px"><div style="border:1px solid #164e63;border-radius:18px;overflow:hidden;background:#0f1c2e"><div style="padding:24px 28px;background:#083344"><div style="color:#67e8f9;font-weight:800;letter-spacing:.08em;font-size:12px">TOBIX TECH</div><div style="color:#94a3b8;font-size:12px;margin-top:5px">FUOYE student updates</div></div><div style="padding:30px 28px"><p style="color:#67e8f9;font-size:13px;margin:0 0 12px">Hi ${esc(input.recipientName)},</p><h1 style="font-size:28px;line-height:1.2;margin:0 0 20px;color:#fff">${esc(input.headline)}</h1>${paragraphs}${input.ctaUrl ? `<a href="${esc(input.ctaUrl)}" style="display:inline-block;margin-top:8px;background:#22d3ee;color:#082f49;padding:14px 20px;border-radius:9px;font-weight:800;text-decoration:none">${esc(input.ctaLabel || "Read more")}</a>` : ""}</div><div style="border-top:1px solid #1e3a4a;padding:20px 28px;text-align:center;color:#64748b;font-size:11px;line-height:1.6">You are receiving this because you opted in to Tobix Tech updates.<br/><a href="${SITE_URL}/api/email/unsubscribe?token=${encodeURIComponent(input.unsubscribeToken)}" style="color:#67e8f9">Unsubscribe from admin updates</a></div></div></div></body></html>`
}

async function recipients(db: ReturnType<typeof createServiceClient>) {
  const { data: profiles } = await db.from("user_profiles").select("email,name").not("email", "is", null)
  const emails = (profiles || []).filter((p) => p.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim()))
  const { data: prefs } = await db.from("email_preferences").select("email,opted_in,unsubscribe_token").in("email", emails.map((p) => p.email!.trim().toLowerCase()))
  const prefMap = new Map<string, { email: string; opted_in?: boolean; unsubscribe_token: string }>((prefs || []).map((p) => [p.email.toLowerCase(), p]))
  const seen = new Set<string>()
  const eligible = emails.filter((p) => { const email = p.email!.trim().toLowerCase(); const pref = prefMap.get(email); if (pref?.opted_in === false || seen.has(email)) return false; seen.add(email); return true })
  const missing = eligible.filter((p) => !prefMap.has(p.email!.trim().toLowerCase())).map((p) => ({ email: p.email!.trim().toLowerCase(), opted_in: true }))
  if (missing.length) {
    const { data: created } = await db.from("email_preferences").upsert(missing, { onConflict: "email" }).select("email,unsubscribe_token")
    for (const pref of created || []) prefMap.set(pref.email, pref)
  }
  return eligible.map((p) => { const email = p.email!.trim().toLowerCase(); return { email, name: p.name || "Student", token: prefMap.get(email)?.unsubscribe_token || email } })
}

export async function GET(req: NextRequest) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const db = createServiceClient()
  const { data, error } = await db.from("email_campaigns").select("*").order("created_at", { ascending: false }).limit(50)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ campaigns: data || [] })
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req)
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const body = await req.json().catch(() => ({}))
  const action = body.action || "draft"
  const id = clean(body.id, 80)
  const db = createServiceClient()
  const payload = { name: clean(body.name, 100) || "Untitled campaign", template_type: clean(body.templateType, 40) || "custom", subject: clean(body.subject, 180), preheader: clean(body.preheader, 180), content: clean(body.content, 12000), cta_label: clean(body.ctaLabel, 60), cta_url: clean(body.ctaUrl, 500), audience: "opted_in", status: "draft", created_by: admin.id, updated_at: new Date().toISOString() }
  if (!payload.subject || !payload.content) return NextResponse.json({ error: "Subject and message are required" }, { status: 400 })
  if (action === "draft") {
    const query = id ? db.from("email_campaigns").update(payload).eq("id", id).select().single() : db.from("email_campaigns").insert(payload).select().single()
    const { data, error } = await query
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ campaign: data })
  }
  const { count } = await db.from("email_campaigns").select("id", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 3600000).toISOString()).in("status", ["sent", "sending"])
  if ((count || 0) >= MAX_CAMPAIGNS_PER_HOUR) return NextResponse.json({ error: "Hourly campaign limit reached. Try again later.", retryAfterSeconds: 3600 }, { status: 429 })
  const list = await recipients(db)
  if (!list.length) return NextResponse.json({ error: "No opted-in users with valid emails found" }, { status: 400 })
  if (list.length > MAX_RECIPIENTS) return NextResponse.json({ error: `This campaign has ${list.length} eligible recipients. The maximum is ${MAX_RECIPIENTS}.` }, { status: 400 })
  const { data: campaign, error: createError } = await db.from("email_campaigns").insert({ ...payload, status: "sending", recipient_count: list.length, created_by: admin.id }).select().single()
  if (createError || !campaign) return NextResponse.json({ error: createError?.message || "Could not create campaign" }, { status: 500 })
  let sent = 0, failed = 0
  for (const recipient of list) {
    const result = await sendEmail({ to: recipient.email, subject: payload.subject, html: campaignHtml({ recipientName: recipient.name, subject: payload.subject, preheader: payload.preheader, headline: payload.name, body: payload.content, ctaLabel: payload.cta_label, ctaUrl: payload.cta_url, unsubscribeToken: recipient.token }) })
    if (result.ok) sent++; else failed++
    await db.from("email_campaign_sends").upsert({ campaign_id: campaign.id, email: recipient.email, status: result.ok ? "sent" : "failed", error: result.ok ? null : "Provider rejected message", sent_at: result.ok ? new Date().toISOString() : null }, { onConflict: "campaign_id,email" })
  }
  await db.from("email_campaigns").update({ status: failed ? "sent_with_errors" : "sent", sent_count: sent, failed_count: failed, sent_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", campaign.id)
  return NextResponse.json({ ok: true, campaignId: campaign.id, sent, failed, totalRecipients: list.length })
}
