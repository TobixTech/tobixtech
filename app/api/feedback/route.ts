import { createHmac } from "node:crypto"
import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const kinds = new Set(["review", "bug", "suggestion", "feature", "contribution", "contact"])
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_BYTES = 12_000
const THIRTY_MIN = 30 * 60_000
const MAX_PER_HALF_HOUR = 4

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max + 1) : ""
}
function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } })
}
function pagePath(value: unknown) {
  if (typeof value !== "string") return null
  try {
    // Do not retain query strings, which may contain tokens or personal data.
    const path = new URL(value, "https://tobixfuoye.com.ng").pathname
    return path.startsWith("/") ? path.slice(0, 255) : null
  } catch { return null }
}

export async function GET() {
  const db = createServiceClient()
  const { data, error } = await db.from("site_feedback")
    .select("id,display_name,message,rating,created_at")
    .eq("kind", "review").eq("approved", true)
    .order("created_at", { ascending: false }).limit(100)
  if (error) {
    console.error("[feedback/public] Unable to retrieve approved reviews", error)
    return jsonError("Reviews are not available yet", 503)
  }
  const reviews = data ?? []
  const count = reviews.length
  const average = count
    ? Math.round(reviews.reduce((sum, review) => sum + (review.rating ?? 0), 0) / count * 10) / 10
    : null
  return NextResponse.json({
    reviews,
    summary: {
      count,
      average,
      sample: "Most recent approved reviews (up to 100)",
      breakdown: [5,4,3,2,1].map(rating => ({
        rating, count: reviews.filter(review => review.rating === rating).length,
      })),
    },
  }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=60" } })
}

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") || 0) > MAX_BYTES) return jsonError("Message is too large", 413)
  let body: Record<string,unknown>
  try {
    const raw = await request.text()
    if (Buffer.byteLength(raw, "utf8") > MAX_BYTES) return jsonError("Message is too large", 413)
    body = JSON.parse(raw) as Record<string,unknown>
    if (!body || typeof body !== "object" || Array.isArray(body)) return jsonError("Invalid request", 400)
  } catch { return jsonError("Invalid request", 400) }

  // Honeypot: legitimate submissions leave this field blank.
  if (clean(body.website, 120)) return NextResponse.json({ success: true, reference: "received" }, { status: 202 })

  const kind = clean(body.kind, 30)
  const display_name = clean(body.name, 100)
  const email = clean(body.email, 254).toLowerCase()
  const subject = kind === "review" ? "TobixFuoye platform review" : clean(body.subject, 160)
  const message = clean(body.message, 3000)
  const rating = kind === "review" ? Number(body.rating) : null

  if (!kinds.has(kind)) return jsonError("Choose a feedback category", 400)
  if (display_name.length < 2 || display_name.length > 100) return jsonError("Enter your name (2–100 characters)", 400)
  if (!emailPattern.test(email) || email.length > 254) return jsonError("Enter a valid email address", 400)
  if (subject.length < 3 || subject.length > 160) return jsonError("Enter a subject (3–160 characters)", 400)
  if (message.length < 10 || message.length > 3000) return jsonError("Please enter 10–3000 characters", 400)
  if (kind === "review" && (!Number.isInteger(rating) || rating! < 1 || rating! > 5)) {
    return jsonError("Select a rating from 1 to 5 stars", 400)
  }
  if (kind === "review" && body.consent !== true) {
    return jsonError("Confirm your name and review may be displayed publicly after moderation", 400)
  }

  const secret = process.env.FEEDBACK_HASH_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!secret) return jsonError("Feedback service is not configured", 503)
  // Use a keyed digest rather than storing visitors' actual network address.
  const address = request.headers.get("x-vercel-forwarded-for")
    || request.headers.get("x-forwarded-for")?.split(",")[0]
    || "unknown"
  const ip_hash = createHmac("sha256",secret).update(address.trim().slice(0,128)).digest("hex")
  const db = createServiceClient()
  const since = new Date(Date.now()-THIRTY_MIN).toISOString()
  const [{ count: recentIp, error: ipError },{ count: recentEmail, error: emailError }] = await Promise.all([
    db.from("site_feedback").select("id", { count:"exact",head:true }).eq("ip_hash",ip_hash).gte("created_at",since),
    db.from("site_feedback").select("id", { count:"exact",head:true }).eq("email",email).gte("created_at",since),
  ])
  if (ipError || emailError) {
    console.error("[feedback/submit] rate limit check unavailable",ipError || emailError)
    return jsonError("Feedback inbox is unavailable. Please try later.", 503)
  }
  if ((recentIp ?? 0)>=MAX_PER_HALF_HOUR || (recentEmail ?? 0)>=3) {
    return jsonError("Too many recent messages. Please try again later.", 429)
  }

  const { data, error } = await db.from("site_feedback").insert({
    kind,status:"new",display_name,email,subject,message,
    rating,approved:false,page_path:pagePath(body.pagePath),ip_hash,
  }).select("id").single()
  if (error || !data) {
    console.error("[feedback/submit] insert failed",error)
    return jsonError("Your message could not be saved. Please try again.", 503)
  }
  return NextResponse.json({
    success:true,reference:data.id.slice(0,8).toUpperCase(),
    message:kind==="review"
      ? "Thanks for your review. It will appear publicly if approved."
      : "Your message has been received in the TobixFuoye support inbox.",
  }, { status:201,headers:{"Cache-Control":"no-store"} })
}
