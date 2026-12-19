import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { NextResponse, type NextRequest } from "next/server"
import {isAuthorizedCron} from "@/lib/notifications/cron-auth"

/**
 * Background auto-match job — runs on a Vercel cron every 3 hours.
 *
 * What it does:
 *   1. For every accommodation with at least 2 seekers in "seeking" status,
 *      run the same compatibility scoring used by the per-save auto-matcher
 *      in /api/accommodation/negotiate/route.ts.
 *   2. For every positive match, flag both seekers as matched (consent pending),
 *      inject [MATCH_FOUND] / [MATCH_PROPOSAL] into both chat histories, and
 *      record the event in roommate_match_notifications.
 *
 * Security:
 *   - Verifies CRON_SECRET header if set (Vercel injects this automatically
 *     for scheduled crons when the env var is present).
 *   - Safe to invoke manually from the admin dashboard as a "Force auto-match"
 *     button — idempotent because it only touches seekers still in "seeking".
 *
 * It intentionally does NOT create booking_groups. Share groups are created
 * at negotiation time (when the student agrees a price with the AI) or by
 * /api/accommodation/admin-match. This job only flags matches so users get
 * their in-chat consent prompt.
 */

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

function getDb() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  )
}

type Seeker = {
  id: string
  session_id: string | null
  accommodation_id: string | null
  accommodation_name: string | null
  gender: string | null
  tribe: string | null
  religion: string | null
  faculty: string | null
  level: string | null
  open_to_other_tribes: boolean | null
  open_to_other_religions: boolean | null
  status: string | null
  group_id: string | null
}

function compatibilityScore(a: Seeker, b: Seeker): number {
  let s = 0
  if (a.gender && b.gender && a.gender === b.gender) s += 30
  else if (a.gender && b.gender && a.gender !== b.gender) return -1 // hard block

  // Tribe: same tribe is best, otherwise only compatible if BOTH are open
  if (a.tribe && b.tribe && a.tribe === b.tribe) s += 30
  else if (a.open_to_other_tribes && b.open_to_other_tribes) s += 20
  else return -1

  // Religion: same religion is best, otherwise only compatible if BOTH are open
  if (a.religion && b.religion && a.religion === b.religion) s += 25
  else if (a.open_to_other_religions && b.open_to_other_religions) s += 20
  else return -1

  // Bonus: same faculty / same level
  if (a.faculty && b.faculty && a.faculty === b.faculty) s += 10
  if (a.level && b.level && a.level === b.level) s += 5

  return s
}

async function injectMatchMessages(
  db: ReturnType<typeof getDb>,
  current: Seeker,
  partner: Seeker,
) {
  if (!current.session_id || !current.accommodation_id) return
  if (!partner.session_id || !partner.accommodation_id) return

  const foundPayload = JSON.stringify({
    partner_faculty: partner.faculty ?? "Not stated",
    partner_level: partner.level ?? "Not stated",
    partner_gender: partner.gender ?? "Not stated",
    partner_tribe: partner.tribe ?? "Not stated",
    partner_religion: partner.religion ?? "Not stated",
    seeker_id: String(current.id),
    partner_id: String(partner.id),
    accommodation_id: String(current.accommodation_id),
    matched_by: "cron",
  })

  const proposalPayload = JSON.stringify({
    partner_faculty: current.faculty ?? "Not stated",
    partner_level: current.level ?? "Not stated",
    partner_gender: current.gender ?? "Not stated",
    partner_tribe: current.tribe ?? "Not stated",
    partner_religion: current.religion ?? "Not stated",
    seeker_id: String(partner.id),
    partner_id: String(current.id),
    accommodation_id: String(partner.accommodation_id),
    matched_by: "cron",
  })

  const foundMsg = {
    role: "assistant",
    id: crypto.randomUUID(),
    parts: [{ type: "text", text: `[MATCH_FOUND: ${foundPayload}]` }],
  }
  const proposalMsg = {
    role: "assistant",
    id: crypto.randomUUID(),
    parts: [{ type: "text", text: `[MATCH_PROPOSAL: ${proposalPayload}]` }],
  }

  // Current user's chat — inject [MATCH_FOUND]
  const { data: chatCurrent } = await db
    .from("chat_histories")
    .select("id, messages")
    .eq("session_id", current.session_id)
    .is("auth_user_id", null)
    .is("booking_flow", null)
    .eq("accommodation_id", current.accommodation_id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (chatCurrent) {
    const msgs = Array.isArray(chatCurrent.messages) ? chatCurrent.messages : []
    await db.from("chat_histories").update({
      messages: [...msgs, foundMsg],
      updated_at: new Date().toISOString(),
    }).eq("id", chatCurrent.id).is("auth_user_id", null).is("booking_flow", null)
  }

  // Partner's chat — inject [MATCH_PROPOSAL]
  const { data: chatPartner } = await db
    .from("chat_histories")
    .select("id, messages")
    .eq("session_id", partner.session_id)
    .is("auth_user_id", null)
    .is("booking_flow", null)
    .eq("accommodation_id", partner.accommodation_id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (chatPartner) {
    const msgs = Array.isArray(chatPartner.messages) ? chatPartner.messages : []
    await db.from("chat_histories").update({
      messages: [...msgs, proposalMsg],
      updated_at: new Date().toISOString(),
    }).eq("id", chatPartner.id).is("auth_user_id", null).is("booking_flow", null)
  }
}

async function runAutomatch() {
  const db = getDb()

  // Grab every seeker that is still actively seeking
  const { data: seekers, error } = await db
    .from("roommate_seekers")
    .select(
      "id, session_id, accommodation_id, accommodation_name, gender, tribe, religion, faculty, level, open_to_other_tribes, open_to_other_religions, status, group_id",
    )
    .eq("status", "seeking")

  if (error) {
    return { ok: false, error: error.message, matches: 0, scanned: 0 }
  }

  if (!seekers || seekers.length < 2) {
    return { ok: true, matches: 0, scanned: seekers?.length ?? 0 }
  }

  // Group seekers by accommodation_id
  const byAccom = new Map<string, Seeker[]>()
  for (const s of seekers) {
    if (!s.accommodation_id) continue
    if (!byAccom.has(s.accommodation_id)) byAccom.set(s.accommodation_id, [])
    byAccom.get(s.accommodation_id)!.push(s as Seeker)
  }

  let matchesMade = 0
  const matchedIds = new Set<string>()

  for (const [, group] of byAccom) {
    if (group.length < 2) continue

    // Greedy pairing: for each seeker, find the highest-scoring un-matched partner
    for (let i = 0; i < group.length; i++) {
      const a = group[i]
      if (matchedIds.has(a.id)) continue

      let best: { partner: Seeker; score: number } | null = null
      for (let j = i + 1; j < group.length; j++) {
        const b = group[j]
        if (matchedIds.has(b.id)) continue
        const score = compatibilityScore(a, b)
        if (score < 0) continue
        if (!best || score > best.score) best = { partner: b, score }
      }

      if (best) {
        // Mark both as matched
        const now = new Date().toISOString()
        await Promise.all([
          db.from("roommate_seekers").update({
            status: "matched",
            matched_with: best.partner.id,
            user_consent: "pending",
            partner_consent: "pending",
            match_proposed_by: "system",
            consent_notified_at: now,
            updated_at: now,
          }).eq("id", a.id),
          db.from("roommate_seekers").update({
            status: "matched",
            matched_with: a.id,
            user_consent: "pending",
            partner_consent: "pending",
            match_proposed_by: "system",
            consent_notified_at: now,
            updated_at: now,
          }).eq("id", best.partner.id),
        ])

        // Audit
        await db.from("roommate_match_notifications").insert([
          {
            seeker_id: a.id,
            partner_id: best.partner.id,
            session_id: a.session_id,
            accommodation_id: a.accommodation_id,
            notification_type: "match_found",
          },
          {
            seeker_id: best.partner.id,
            partner_id: a.id,
            session_id: best.partner.session_id,
            accommodation_id: best.partner.accommodation_id,
            notification_type: "match_proposal",
          },
        ])

        // Inject chat notifications so users see the consent prompt
        await injectMatchMessages(db, a, best.partner)

        matchedIds.add(a.id)
        matchedIds.add(best.partner.id)
        matchesMade++
      }
    }
  }

  return { ok: true, matches: matchesMade, scanned: seekers.length }
}

async function handle(req: NextRequest) {
  if(!isAuthorizedCron(req))return NextResponse.json({error:"Forbidden"},{status:403})
  if(!process.env.SUPABASE_SERVICE_ROLE_KEY)return NextResponse.json({error:"Service configuration unavailable"},{status:503})

  try {
    const result = await runAutomatch()
    return NextResponse.json({ ...result, ranAt: new Date().toISOString() })
  } catch (err) {
    console.error("[cron/roommate-automatch] error:", err)
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "unknown" },
      { status: 500 },
    )
  }
}

export const GET = handle
export const POST = handle
