import { NextResponse } from "next/server"
import { createHash } from "node:crypto"
import { createServiceClient } from "@/lib/supabase/service"

export const runtime = "nodejs"

const CATEGORIES = new Set(["review", "problem", "suggestion", "contribution", "contact"])
const ADDRESS = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : ""
const noStore = { "Cache-Control": "no-store" }

export async function POST(request: Request) {
  try {
    const raw = await request.text()
    if (new TextEncoder().encode(raw).byteLength > 12_000) {
      return NextResponse.json({ error: "Message is too large" }, { status: 413 })
    }
    const input = JSON.parse(raw) as Record<string, unknown>
    if (input.website) return NextResponse.json({ success: true }) // hidden honeypot
    const category = clean(input.category, 30)
    const name = clean(input.name, 100)
    const email = clean(input.email, 254).toLowerCase()
    const subject = clean(input.subject, 180)
    const message = clean(input.message, 4000)
    const area = clean(input.area, 80) || "general"
    const rating = category === "review" ? Number(input.rating) : null
    // All site sections share one support inbox, with a lightweight area label.

    if (!CATEGORIES.has(category) || name.length < 2 || subject.length < 3 || message.length < 10 ||
        (email && !ADDRESS.test(email)) || (category === "review" && (!Number.isInteger(rating) || rating! < 1 || rating! > 5))) {
      return NextResponse.json({ error: "Check the name, subject, message and rating." }, { status: 400, headers: noStore })
    }
    // Daily salt changes the non-reversible IP digest, avoiding permanent address tracking.
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"
    const salt = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!salt) return NextResponse.json({ error: "Feedback is temporarily unavailable" }, { status: 503 })
    const ipHash = createHash("sha256").update(salt + new Date().toISOString().slice(0,10) + ip).digest("hex")
    const db = createServiceClient()
    const cutoff = new Date(Date.now() - 60 * 60 * 1000).toISOString()
    const { count, error: limitError } = await db.from("student_feedback").select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash).gte("created_at", cutoff)
    if (limitError) {
      console.error("[student-feedback] rate-limit query failed", limitError)
      return NextResponse.json({ error: "Unable to submit feedback right now" }, { status: 503 })
    }
    if ((count ?? 0) >= 4) return NextResponse.json({ error: "Too many submissions. Try again later." }, { status: 429 })
    const { error } = await db.from("student_feedback").insert({
      category, area, display_name: name, email: email || null, subject, message, rating, ip_hash: ipHash
    })
    if (error) {
      console.error("[student-feedback] save failed", error)
      return NextResponse.json({ error: "Unable to save your message" }, { status: 503 })
    }
    return NextResponse.json({ success: true, message: "Received. Thank you for helping improve TobixFuoye." }, { status: 201, headers: noStore })
  } catch {
    return NextResponse.json({ error: "Invalid feedback request" }, { status: 400 })
  }
}

export async function GET() {
  try {
    const db = createServiceClient()
    const { data, error } = await db.from("student_feedback")
      .select("id,display_name,subject,message,rating,created_at")
      .eq("category", "review").eq("approved_for_public", true)
      .order("created_at", { ascending: false }).limit(20)
    if (error) throw error
    return NextResponse.json({ reviews: data ?? [] }, { headers: noStore })
  } catch (error) {
    console.error("[student-feedback] unable to load public reviews", error)
    return NextResponse.json({ reviews: [] }, { status: 503, headers: noStore })
  }
}
