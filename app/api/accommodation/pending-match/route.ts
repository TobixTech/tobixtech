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
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const sessionId = searchParams.get("sessionId")
  if (!sessionId) return NextResponse.json({ match: null })

  const db = getDb()

  // Look up this session's seeker row
  const { data: seeker } = await db
    .from("roommate_seekers")
    .select("id, status, matched_with, accommodation_id, user_consent, partner_consent, match_proposed_by, admin_matched, full_name, faculty, level, gender, tribe, religion")
    .eq("session_id", sessionId)
    .eq("status", "matched")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!seeker || !seeker.matched_with) return NextResponse.json({ match: null })

  // Fetch partner details (only non-identifying attributes)
  const { data: partner } = await db
    .from("roommate_seekers")
    .select("id, faculty, level, gender, tribe, religion, accommodation_id")
    .eq("id", seeker.matched_with)
    .maybeSingle()

  if (!partner) return NextResponse.json({ match: null })

  // Check if the chat history already contains a match message for this accommodation
  const { data: chat } = await db
    .from("chat_histories")
    .select("id, messages, accommodation_id")
    .eq("session_id", sessionId)
    .eq("accommodation_id", seeker.accommodation_id)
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
      accommodation_id: String(seeker.accommodation_id),
      type: seeker.match_proposed_by === "admin" || seeker.admin_matched ? "match_found" : "match_found",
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
  })
}
