import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { AD_PLACEMENTS, AD_TARGETS, AD_VARIANTS, safeAdHref, safeAdImage } from "@/lib/ads/ad-policy"
import {isSlotKey} from "@/lib/ads/studio"

export const dynamic = "force-dynamic"

const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i
const noStore = { "Cache-Control": "no-store" }

async function isAdmin() {
  const auth = await createClient()
  const { data: { user }, error } = await auth.auth.getUser()
  return !error && hasTrustedAdminRole(user)
}
function text(value: unknown, limit: number): string {
  return typeof value === "string" ? value.trim().slice(0, limit) : ""
}
function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === "string" && allowed.includes(value as T)
}
function clamp(value: unknown, max: number, fallback: number): number {
  if (value === undefined || value === null || value === "") return fallback
  const num = Number(value)
  return Number.isFinite(num) ? Math.min(max, Math.max(0, Math.floor(num))) : fallback
}
function dateOrNull(value: unknown): string | null | undefined {
  if (value === undefined) return undefined
  if (value === null || value === "") return null
  if (typeof value !== "string") return undefined
  const valueMs = Date.parse(value)
  return Number.isFinite(valueMs) ? new Date(valueMs).toISOString() : undefined
}
function validatePayload(body: Record<string, unknown>, partial = false) {
  const update: Record<string, unknown> = {}
  const set = (key: string, value: unknown) => { update[key] = value }
  if (!partial || "title" in body) {
    const title = text(body.title, 140)
    if (!title) return { error: "An ad headline is required." }
    set("title", title)
  }
  if (!partial || "advertiser_kind" in body) {
    if (body.advertiser_kind !== undefined && body.advertiser_kind !== "house" && body.advertiser_kind !== "direct")
      return { error: "Choose an internal promotion or direct sponsor." }
    set("advertiser_kind", body.advertiser_kind === "direct" ? "direct" : "house")
  }
  if (!partial || "slot_key" in body) {
    if (body.slot_key===null || body.slot_key===undefined || body.slot_key==="") set("slot_key",null)
    else if(isSlotKey(body.slot_key))set("slot_key",body.slot_key)
    else return {error:"Select an available ad placement."}
  }
  if (!partial || "advertiser_name" in body) set("advertiser_name", text(body.advertiser_name, 120) || null)
  if (!partial || "booked_amount_ngn" in body) {
    const amount = body.booked_amount_ngn
    if (amount === null || amount === undefined || amount === "") set("booked_amount_ngn", null)
    else if (typeof amount === "number" && Number.isFinite(amount) && amount >= 0 && amount <= 1000000000)
      set("booked_amount_ngn", Math.round(amount * 100) / 100)
    else return { error: "Enter a valid booked campaign amount in naira." }
  }
  if (!partial || "subtitle" in body) set("subtitle", text(body.subtitle, 350))
  if (!partial || "badge_text" in body) set("badge_text", text(body.badge_text, 45))
  if (!partial || "cta_text" in body) set("cta_text", text(body.cta_text, 45) || "Learn more")
  if (!partial || "cta_link" in body) {
    const href = safeAdHref(body.cta_link)
    if (!href) return { error: "Enter a safe HTTP(S) or internal CTA link." }
    set("cta_link", href)
  }
  if (!partial || "image_url" in body) {
    if (body.image_url === "" || body.image_url === null || body.image_url === undefined) set("image_url", null)
    else {
      const image = safeAdImage(body.image_url)
      if (!image) return { error: "Ad images must use a safe HTTPS or internal URL." }
      set("image_url", image)
    }
  }
  if (!partial || "variant" in body) {
    if (!isOneOf(body.variant, AD_VARIANTS)) return { error: "Invalid advertisement format." }
    set("variant", body.variant)
  }
  if (!partial || "placement" in body) {
    const placement = body.placement ?? "inline"
    if (!isOneOf(placement, AD_PLACEMENTS)) return { error: "Invalid advertisement placement." }
    set("placement", placement)
  }
  if (!partial || "page_target" in body) {
    const target = body.page_target ?? "all"
    if (!isOneOf(target, AD_TARGETS)) return { error: "Invalid page target." }
    set("page_target", target)
  }
  if (!partial || "is_active" in body) {
    if (body.is_active !== undefined && typeof body.is_active !== "boolean") return { error: "Invalid active status." }
    set("is_active", body.is_active !== false)
  }
  if (!partial || "priority" in body) set("priority", clamp(body.priority, 100, 5))
  if (!partial || "frequency" in body) set("frequency", clamp(body.frequency, 100, 0))
  if (!partial || "max_impressions_per_session" in body)
    set("max_impressions_per_session", clamp(body.max_impressions_per_session, 10, 1))
  if (!partial || "interstitial_delay_seconds" in body)
    set("interstitial_delay_seconds", clamp(body.interstitial_delay_seconds, 10, 0))
  if (!partial || "starts_at" in body) {
    const date = body.starts_at === undefined && !partial ? null : dateOrNull(body.starts_at)
    if (date === undefined) return { error: "Invalid start date." }
    set("starts_at", date)
  }
  if (!partial || "ends_at" in body) {
    const date = body.ends_at === undefined && !partial ? null : dateOrNull(body.ends_at)
    if (date === undefined) return { error: "Invalid end date." }
    set("ends_at", date)
  }
  if (update.starts_at && update.ends_at && String(update.ends_at) < String(update.starts_at))
    return { error: "The end date must be after the start date." }
  return { update }
}

export async function GET(request: NextRequest) {
  // Public endpoint only returns active, currently scheduled, non-sensitive creative fields.
  const target = request.nextUrl.searchParams.get("target") || "all"
  const variant = request.nextUrl.searchParams.get("variant")
  if (!isOneOf(target, AD_TARGETS) || (variant && !isOneOf(variant, AD_VARIANTS)))
    return NextResponse.json({ error: "Invalid ad filter." }, { status: 400, headers: noStore })
  const now = new Date().toISOString()
  const db = createServiceClient()
  let query = db.from("ads")
    .select("id,title,subtitle,cta_text,cta_link,image_url,badge_text,variant,placement,frequency,interstitial_delay_seconds,max_impressions_per_session,priority")
    .eq("is_active", true)
    .or(target === "all" ? "page_target.eq.all" : `page_target.eq.all,page_target.eq.${target}`)
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`ends_at.is.null,ends_at.gte.${now}`)
    .order("priority", { ascending: false }).limit(15)
  if (variant) query = query.eq("variant", variant)
  const { data, error } = await query
  if (error) {
    console.error("[ads] Failed to read approved ad inventory", error.code)
    return NextResponse.json({ ads: [] }, { status: 503, headers: noStore })
  }
  const ads = (data ?? []).filter(item => {
    if (!safeAdHref(item.cta_link)) return false
    return true
  })
  return NextResponse.json({ ads }, { headers: noStore })
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }) }
  const { update, error } = validatePayload(body)
  if (error || !update) return NextResponse.json({ error }, { status: 400 })
  const db = createServiceClient()
  const { data, error: dbError } = await db.from("ads").insert(update).select("*").single()
  if (dbError) return NextResponse.json({ error: "Unable to create ad." }, { status: 500 })
  return NextResponse.json({ ad: data }, { status: 201, headers: noStore })
}

export async function PATCH(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  let body: Record<string, unknown>
  try { body = await request.json() } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }) }
  if (typeof body.id !== "string" || !UUID.test(body.id)) return NextResponse.json({ error: "Invalid ad ID." }, { status: 400 })
  const { update, error } = validatePayload(body, true)
  if (error) return NextResponse.json({ error }, { status: 400 })
  if (!update || !Object.keys(update).length) return NextResponse.json({ error: "No changes supplied." }, { status: 400 })
  const db = createServiceClient()
  const { data, error: dbError } = await db.from("ads").update({ ...update, updated_at: new Date().toISOString() })
    .eq("id", body.id).select("*").maybeSingle()
  if (dbError) return NextResponse.json({ error: "Unable to save ad." }, { status: 500 })
  if (!data) return NextResponse.json({ error: "Ad not found." }, { status: 404 })
  return NextResponse.json({ ad: data }, { headers: noStore })
}

export async function DELETE(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const id = request.nextUrl.searchParams.get("id")
  if (!id || !UUID.test(id)) return NextResponse.json({ error: "Invalid ad ID." }, { status: 400 })
  const db = createServiceClient()
  const { error } = await db.from("ads").delete().eq("id", id)
  if (error) return NextResponse.json({ error: "Unable to delete ad." }, { status: 500 })
  return NextResponse.json({ ok: true }, { headers: noStore })
}
