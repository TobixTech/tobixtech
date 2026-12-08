import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { NextResponse } from "next/server"

function getDb() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

// Returns the latest pending match notification for a given session_id.
// Used by the client to poll on mount and show match cards even when the chat isn't open.
// Also returns any un-acknowledged admin-unmatch notice so the user can see why
// their previous match was undone (e.g. cross-hostel pairing).
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const sessionId = searchParams.get("sessionId")
  if (!sessionId) return NextResponse.json({ match: null, notice: null })

  const db = getDb()

  // --- Unmatch notice: show once for any seeking seeker whose last match was
  // admin-undone and who hasn't dismissed the notice yet. Joined below with an
  // accommodation name so the banner can say "Your listing was Sunshine Apartment".
  const { data: noticeSeeker } = await db
    .from("roommate_seekers")
    .select("id, accommodation_id, accommodation_name, unmatch_reason, unmatched_at, notice_seen_at, full_name")
    .eq("session_id", sessionId)
    .not("unmatch_reason", "is", null)
    .not("unmatched_at", "is", null)
    .order("unmatched_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  let notice: {
    seeker_id: string
    accommodation_id: string | null
    accommodation_name: string | null
    reason: string
    unmatched_at: string
  } | null = null
  if (
    noticeSeeker?.unmatch_reason &&
    noticeSeeker.unmatched_at &&
    (!noticeSeeker.notice_seen_at ||
      new Date(noticeSeeker.notice_seen_at).getTime() < new Date(noticeSeeker.unmatched_at).getTime())
  ) {
    notice = {
      seeker_id: String(noticeSeeker.id),
      accommodation_id: noticeSeeker.accommodation_id ? String(noticeSeeker.accommodation_id) : null,
      accommodation_name: noticeSeeker.accommodation_name ?? null,
      reason: noticeSeeker.unmatch_reason,
      unmatched_at: noticeSeeker.unmatched_at,
    }
  }

  // Look up this session's seeker row
  const { data: seeker } = await db
    .from("roommate_seekers")
    .select("id, status, matched_with, accommodation_id, user_consent, partner_consent, match_proposed_by, admin_matched, full_name, faculty, level, gender, tribe, religion")
    .eq("session_id", sessionId)
    .in("status", ["matched", "pending_match"])
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!seeker || !seeker.matched_with) return NextResponse.json({ match: null, notice })

  // Fetch partner details (only non-identifying attributes)
  const { data: partner } = await db
    .from("roommate_seekers")
    .select("id, full_name, photo_url, faculty, department, level, gender, tribe, religion, language, sleep_schedule, study_preference, accommodation_id, accommodation_name, budget_negotiated, notes")
    .eq("id", seeker.matched_with)
    .maybeSingle()

  if (!partner) return NextResponse.json({ match: null, notice })

  // Check if the chat history already contains a match message for this accommodation
  const { data: chat } = await db
    .from("chat_histories")
    .select("id, messages, accommodation_id")
    .eq("session_id", sessionId)
    .is("auth_user_id", null)
    .is("booking_flow", null)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  const hasMatchMsg = Array.isArray(chat?.messages) && chat.messages.some((m: { parts?: { text?: string }[] }) =>
    m?.parts?.some((p) => p?.text?.includes("[MATCH_FOUND") || p?.text?.includes("[MATCH_PROPOSAL"))
  )

  return NextResponse.json({
    match: {
      seeker_id: String(seeker.id),
      partner_id: String(partner.id),
      accommodation_id: seeker.accommodation_id ? String(seeker.accommodation_id) : null,
      type: seeker.match_proposed_by === "admin" || seeker.admin_matched ? "match_found" : "match_found",
      partner_name: partner.full_name ?? "Your proposed roommate",
      partner_photo_url: partner.photo_url ?? null,
      partner_notes: partner.notes ?? null,
      partner_sleep_schedule: partner.sleep_schedule ?? null,
      partner_study_preference: partner.study_preference ?? null,
      partner_language: partner.language ?? null,
      partner_budget: partner.budget_negotiated ?? null,
      partner_department: partner.department ?? "Not stated",
      partner_faculty: partner.faculty ?? "Not stated",
      partner_level: partner.level ?? "Not stated",
      partner_gender: partner.gender ?? "Not stated",
      partner_tribe: partner.tribe ?? "Not stated",
      partner_religion: partner.religion ?? "Not stated",
      user_consent: seeker.user_consent,
      partner_consent: seeker.partner_consent,
      has_chat_message: hasMatchMsg,
      chat_id: chat?.id ?? null,
    },
    notice,
  })
}
