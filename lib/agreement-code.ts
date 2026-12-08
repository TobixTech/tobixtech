// ============================================================================
// AGREEMENT CODE — shared library
// ============================================================================
// This module is the SINGLE SOURCE OF TRUTH for minting and resolving TobixAI
// agreement codes. It is consumed by:
//
//   - /api/accommodation/code-status   (the sticker fetches this; it mints
//                                       on demand from saved chat history)
//   - /api/accommodation/negotiate     (no longer mints, but uses helpers
//                                       to scrub LLM-invented codes from
//                                       the chat context before LLM calls)
//
// Format: `TBX-XXXXX` (3-letter brand + dash + 5 chars from a confusable-free
// 32-char alphabet → ~33 million combinations). Personal slot codes append a
// `-N` suffix (e.g. TBX-2A4F9-1, TBX-2A4F9-2) when a booking is shared.
//
// CRITICAL: the LLM never picks codes. Its messages contain only the literal
// placeholder `[GENERATE_CODE]`, which the UI resolves at render time by
// hitting /api/accommodation/code-status. That endpoint validates that all
// prerequisites (name, occupancy, verification image, agreed price) are met
// against the saved chat history, then mints (or returns) the unique code.
// ============================================================================

import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js"
import { activateAgentPhase } from "@/lib/chat-phase"

// ─────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────

export const SITE_ORIGIN = "https://tobixfuoye.com.ng"

/** Strict regex for the canonical bare code base (no personal slot suffix). */
export const CODE_BASE_REGEX = /^TBX-[A-HJ-NP-Z2-9]{5}$/

/** Matches both the bare base and any -N personal slot suffix. */
export const CODE_ANY_REGEX = /\bTBX(?:-[A-HJ-NP-Z2-9]{5}|[A-HJ-NP-Z2-9]{3})(?:-\d+)?\b/g

/** 32 confusable-free chars (no 0/O, no 1/I/L). */
const SAFE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

export type DB = SupabaseClient

/** Build a service-role client for server-side writes. */
export function getAgreementServiceClient(): DB {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

/** /booking/<code> URL the student can use to track their booking. */
export function bookingUrl(personOrGroupCode: string): string {
  return `${SITE_ORIGIN}/booking/${personOrGroupCode}`
}

// ─────────────────────────────────────────────────────────────────────────
// Code minting
// ─────────────────────────────────────────────────────────────────────────

/** Generate a candidate `TBX-XXXXX` base. */
function mintCodeBase(): string {
  let body = ""
  for (let i = 0; i < 5; i++) body += SAFE_ALPHABET[Math.floor(Math.random() * SAFE_ALPHABET.length)]
  return `TBX-${body}`
}

/**
 * Mint a `TBX-XXXXX` base that's guaranteed unique against `agreement_codes`
 * (matches against any code starting with the candidate, so personal slot
 * codes `TBX-XXXXX-1` / `TBX-XXXXX-2` are also accounted for).
 */
export async function mintUniqueCodeBase(db: DB, attempts = 8): Promise<string> {
  for (let i = 0; i < attempts; i++) {
    const candidate = mintCodeBase()
    const { data, error } = await db
      .from("agreement_codes")
      .select("code")
      .or(`code.eq.${candidate},code.ilike.${candidate}-%`)
      .limit(1)
    if (error) {
      console.error("[agreement-code] collision-check error, retrying:", error.message)
      continue
    }
    if (!data || data.length === 0) return candidate
    console.warn("[agreement-code] code collision on", candidate, "— retrying")
  }
  // Last-resort fallback: append a timestamp tail so we never block a
  // booking on the (essentially impossible) all-attempts-collide case.
  const fallback = `${mintCodeBase()}${Date.now().toString(36).toUpperCase().slice(-2)}`
  console.error("[agreement-code] all collision attempts failed, using fallback:", fallback)
  return fallback
}

// ─────────────────────────────────────────────────────────────────────────
// Prerequisite extraction (from saved chat history)
// ─────────────────────────────────────────────────────────────────────────

type StoredMessage = {
  role?: string
  content?: unknown
  parts?: Array<{ type?: string; text?: string }>
}

/** Flatten a stored chat message into a plain text blob. */
function flatten(m: StoredMessage): string {
  if (Array.isArray(m?.parts)) {
    return m.parts
      .filter((p) => p?.type === "text")
      .map((p) => p?.text ?? "")
      .join(" ")
  }
  if (typeof m?.content === "string") return m.content
  return ""
}

const NAME_INTRO_REGEXES: RegExp[] = [
  /\bmy\s+name\s+is\s+([a-z][a-z' .-]{1,60})/i,
  /\bi\s*am\s+([a-z][a-z' .-]{1,60})/i,
  /\bi'?m\s+([a-z][a-z' .-]{1,60})/i,
  /\bthis\s+is\s+([a-z][a-z' .-]{1,60})/i,
  /\bname[:\s]+([a-z][a-z' .-]{1,60})/i,
  /\bcall\s+me\s+([a-z][a-z' .-]{1,60})/i,
  /\b(?:am|na)\s+([a-z][a-z' .-]{1,60})/i, // pidgin: "am Tobi" / "na Tobi"
]

const NAME_ASK_RE =
  /\b(your\s+(full\s+)?name|tell\s+me\s+your\s+name|what(?:'?s|\s+is)\s+your\s+name|may\s+i\s+have\s+your\s+name|can\s+i\s+(have|get)\s+your\s+name)\b/i

function cleanName(raw: string): string | null {
  const stripped = raw
    .replace(/\b(and|with|but|so|please|thanks?|sir|ma'?am)\b.*$/i, "")
    .trim()
  if (stripped.length < 2) return null
  return stripped
    .split(/\s+/)
    .slice(0, 3)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ")
}

/** Detect the student's name from explicit intros OR bare-name replies to a name-ask. */
function detectName(messages: StoredMessage[]): string | null {
  const userText = messages
    .filter((m) => m.role === "user")
    .map(flatten)
    .join("\n")
    .toLowerCase()

  for (const re of NAME_INTRO_REGEXES) {
    const m = userText.match(re)
    const cleaned = m?.[1] ? cleanName(m[1]) : null
    if (cleaned) return cleaned
  }

  // Fallback: assistant asked for a name → next user reply is the name.
  for (let i = 0; i < messages.length - 1; i++) {
    if (messages[i].role !== "assistant") continue
    if (!NAME_ASK_RE.test(flatten(messages[i]))) continue
    for (let j = i + 1; j < messages.length; j++) {
      if (messages[j].role !== "user") continue
      const reply = flatten(messages[j]).trim()
      if (
        reply.length >= 2 &&
        reply.length <= 60 &&
        !/\d/.test(reply) &&
        !/[?@/]/.test(reply) &&
        !/\[verification_image_received/i.test(reply) &&
        /^[a-zA-Z][a-zA-Z' .-]*$/.test(reply)
      ) {
        const cleaned = cleanName(reply)
        if (cleaned) return cleaned
      }
      break // first user reply consumed either way
    }
  }
  return null
}

/** Extract the verification image URL from a `[VERIFICATION_IMAGE_RECEIVED: …]` tag. */
function detectVerificationImage(messages: StoredMessage[]): string | null {
  const blob = messages.map(flatten).join("\n")
  const m = blob.match(/\[verification_image_received:\s*(https?:\/\/[^\]]+)\]/i)
  return m?.[1] ?? null
}

/** Detect explicit occupancy intent ("alone" / "with N roommates" / "N of us"). */
function detectOccupancy(
  messages: StoredMessage[],
  listingMode: "solo" | "shared" | "both",
  listingMaxRoommates: number,
): number | null {
  // Solo-only listings always return 1
  if (listingMode === "solo" || listingMaxRoommates <= 1) return 1

  const userText = messages
    .filter((m) => m.role === "user")
    .map(flatten)
    .join("\n")
    .toLowerCase()

  const explicitSolo =
    /\b(?:i|i'?m)?\s*(?:want|going|prefer|hope|like|will|would|wanna)?\s*(?:to\s+)?(?:stay|live|be|move\s+in)?\s*alone\b/.test(
      userText,
    ) ||
    /\bjust\s+me\b/.test(userText) ||
    /\bby\s+my\s*self\b/.test(userText) ||
    /\bonly\s+me\b/.test(userText) ||
    /\bsolo\b/.test(userText) ||
    /\bno\s+roomm?ates?\b/.test(userText)

  if (explicitSolo) {
    // Shared-only listings reject solo intent.
    if (listingMode === "shared") return null
    return 1
  }

  const roommateMatch = userText.match(
    /\b(?:with\s+)?(one|two|three|1|2|3)\s+(?:roomm?ates?|partners?|housemates?|other)\b/,
  )
  if (roommateMatch) {
    const word = roommateMatch[1]
    const n = word === "one" ? 1 : word === "two" ? 2 : word === "three" ? 3 : Number(word)
    return Math.min(4, n + 1) // "with N roommates" → N+1 occupants
  }

  const groupMatch = userText.match(
    /\b(?:we\s+are|there\s+(?:are|will\s+be)|(?:total\s+of\s+)?)(2|3|4|two|three|four)\s+of\s+us\b/,
  )
  if (groupMatch) {
    const w = groupMatch[1]
    return w === "two" ? 2 : w === "three" ? 3 : w === "four" ? 4 : Number(w)
  }

  // Check for explicit sharing intent without specific number
  const wantsToShare =
    /\b(?:want|looking|need|prefer|find|get|search)(?:ing)?\s*(?:a|to)?\s*(?:roomm?ate|partner|share|someone)\b/.test(userText) ||
    /\bshare\s*(?:with|the)?\s*(?:someone|a\s+roomm?ate)?\b/.test(userText) ||
    /\blooking\s+for\s+(?:a\s+)?(?:roomm?ate|partner|someone)\b/.test(userText) ||
    /\bfind\s+(?:me\s+)?(?:a\s+)?roomm?ate\b/.test(userText) ||
    /\bneed\s+(?:a\s+)?roomm?ate\b/.test(userText) ||
    /\bwith\s+(?:a\s+)?roomm?ate\b/.test(userText)

  if (wantsToShare) {
    // User wants to share but didn't specify a number - default to 2 occupants
    return 2
  }

  return null
}

function parseNairaAmount(text: string): number | null {
  const match = text.match(/(?:₦|NGN|naira|\bN)\s?([\d][\d,\s.]{0,15})(k)?/i)
  if (!match) return null
  const amount = Number.parseFloat(match[1].replace(/[,\s]/g, "")) * (match[2] ? 1000 : 1)
  return Number.isSafeInteger(Math.round(amount)) && amount >= 1000 ? Math.round(amount) : null
}

/** Get the agreed rent from assistant messages, never a fee-inclusive total. */
export function detectAgreedRent(messages: unknown[]): number | null {
  const assistantMessages = messages
    .filter((message): message is StoredMessage =>
      typeof message === "object" && message !== null &&
      "role" in message && (message as { role?: unknown }).role === "assistant",
    )
    .map(flatten)
    .reverse()

  for (const text of assistantMessages) {
    const lines = text.split(/\r?\n/)
    const explicitRent = lines
      .map(line => line.trim())
      .find(line => /(?:^|[\s*_-])rent\s*[:\-]/i.test(line))
    if (explicitRent) {
      const amount = parseNairaAmount(explicitRent)
      if (amount !== null) return amount
    }

    const annualRent = lines
      .map(line => line.trim())
      .find(line => /\bannual\s+rent\b/i.test(line))
    if (annualRent) {
      const amount = parseNairaAmount(annualRent)
      if (amount !== null) return amount
    }
  }

  for (const text of assistantMessages) {
    const lines = text.split(/\r?\n/)
    const rentContext = lines
      .map(line => line.trim())
      .find(line =>
        /\bper\s+(?:year|annum)\b/i.test(line) &&
        !/\b(?:platform|processing|vat|total payable|fees?)\b/i.test(line),
      )
    if (rentContext) {
      const amount = parseNairaAmount(rentContext)
      if (amount !== null) return amount
    }
  }

  return null
}

export type Prereqs = {
  name: string | null
  occupancy: number | null
  imageUrl: string | null
  agreedPrice: number | null
  missing: string[]
}

export function extractPrereqs(
  messages: StoredMessage[],
  listingMode: "solo" | "shared" | "both",
  listingMaxRoommates: number,
  pendingImageUrlFromColumn: string | null,
  profileName?: string | null,
): Prereqs {
  const name = profileName ? cleanName(profileName) : detectName(messages)
  const occupancy = detectOccupancy(messages, listingMode, listingMaxRoommates)
  const imageUrl = pendingImageUrlFromColumn ?? detectVerificationImage(messages)
  const agreedPrice = detectAgreedRent(messages)

  const missing: string[] = []
  if (!name) missing.push("your full name")
  if (!occupancy) {
    missing.push(
      listingMode === "shared"
        ? `how many roommates you will share with (this apartment requires sharing — pick 1, 2 or up to ${Math.max(1, listingMaxRoommates - 1)})`
        : "how many people will stay (alone, or with 1, 2 or 3 roommates)",
    )
  }
  if (!imageUrl) missing.push("a verification selfie")
  if (!agreedPrice || agreedPrice <= 0) missing.push("a final agreed price in Naira")

  return { name, occupancy, imageUrl, agreedPrice, missing }
}

// ─────────────────────────────────────────────────────────────────────────
// Main orchestrator
// ─────────────────────────────────────────────────────────────────────────

export type CodeStatus =
  | {
      status: "ready"
      code: string
      groupCode: string
      url: string
      sharePrice: number
      totalPrice: number
      maxOccupants: number
      verifiedByName: string
      payerEmail: string
      bookingId: string
      paymentStatus: "unpaid" | "paid" | "expired"
    }
  | {
      status: "expired"
      code: string
    }
  | {
      status: "pending"
      missing: string[]
    }
  | {
      status: "error"
      error: string
    }

/**
 * Look up an existing code for this session+accommodation, or mint a new one
 * if all prerequisites are present in the saved chat history.
 *
 * This is invoked by the UI sticker on render. It is idempotent: repeated
 * calls for the same session/accommodation always return the same code (no
 * "anyhow" generation — exactly one code per booking).
 */
export async function getOrMintCodeForSession(
  db: DB,
  sessionId: string,
  accommodationId: string,
  options: { roommateSessionId?: string; profileName?: string | null; authUserId?: string; bookingFlow?: "manual" | "negotiated"; payerEmail?: string } = {},
): Promise<CodeStatus> {
  const roommateSessionId = options.roommateSessionId ?? sessionId
  // Legacy code status must never act on a server-owned session.
  const { data: sessionOwner, error: ownerError } = await db.from("chat_histories")
    .select("auth_user_id, booking_flow").eq("session_id", sessionId).eq("accommodation_id", accommodationId).maybeSingle()
  if (ownerError || (sessionOwner?.auth_user_id ?? null) !== (options.authUserId ?? null) ||
      (options.authUserId && sessionOwner?.booking_flow !== (options.bookingFlow ?? "manual"))) {
    return { status: "error", error: "Booking session could not be verified" }
  }
  // 1) Already minted? Return it. We DO NOT filter out expired rows — we
  // surface them as "expired" status so the sticker can show a clear notice
  // instead of silently re-minting a fresh code on top of a killed booking.
  const { data: existingRows, error: existingErr } = await db
    .from("agreement_codes")
    .select(
      "id, code, share_amount, negotiated_price, status, payment_status, group_id, slot_number, occupant_name, occupant_email, auth_user_id",
    )
    .eq("session_id", sessionId)
    .eq("accommodation_id", accommodationId)
    .order("created_at", { ascending: false })
    .limit(1)

  if (existingErr) {
    console.error("[agreement-code] existing lookup error:", existingErr.message)
    return { status: "error", error: "Database lookup failed" }
  }

  if (existingRows && existingRows.length > 0) {
    const row = existingRows[0]
    if ((row.auth_user_id ?? null) !== (options.authUserId ?? null)) return { status: "error", error: "Booking session could not be verified" }
    // Treat expired OR refunded codes as "expired" — the student needs to
    // start fresh. A refunded booking is effectively cancelled.
    if (row.status === "expired" || row.payment_status === "expired" || row.payment_status === "refunded") {
      return { status: "expired", code: row.code }
    }
    const total = Number(row.negotiated_price ?? 0)
    const share = Number(row.share_amount ?? 0)
    // Resolve group code from booking_groups when we have a group_id.
    let groupCode = row.code
    let maxOccupants = 1
    if (row.group_id) {
      const { data: grp } = await db
        .from("booking_groups")
        .select("group_code, max_occupants")
        .eq("id", row.group_id)
        .single()
      if (grp) {
        groupCode = grp.group_code
        maxOccupants = Math.max(1, Math.min(4, Number(grp.max_occupants ?? 1)))
      }
    }
    return {
      status: "ready",
      code: row.code,
      groupCode,
      url: bookingUrl(row.code),
      sharePrice: share > 0 ? share : total,
      totalPrice: total,
      maxOccupants,
      verifiedByName: row.occupant_name ?? "",
      payerEmail: row.occupant_email ?? "",
      bookingId: row.id,
      paymentStatus: (row.payment_status as "unpaid" | "paid" | "expired") ?? "unpaid",
    }
  }

  // 2) Load listing rules + chat history for prereq extraction.
  const { data: listing, error: listErr } = await db
    .from("accommodations")
    .select("id, name, max_roommates, occupancy_mode, min_price, max_price, is_available, rooms_available")
    .eq("id", accommodationId)
    .single()

  if (listErr || !listing) {
    return { status: "error", error: "Listing not found" }
  }

  if (options.bookingFlow === "negotiated" &&
      (listing.occupancy_mode === "shared" || !listing.is_available || Number(listing.rooms_available ?? 0) < 1)) {
    return { status: "error", error: "This listing is not currently available for solo negotiation" }
  }
  const listingMode = (listing.occupancy_mode ?? "both") as "solo" | "shared" | "both"
  const listingMaxRoommates = Math.max(1, Math.min(4, Number(listing.max_roommates ?? 1)))
  const listingMinPrice = Number(listing.min_price ?? 0)

  const { data: chat, error: chatErr } = await db
    .from("chat_histories")
    .select("id, messages, pending_verification_image_url")
    .eq("session_id", sessionId)
    .eq("accommodation_id", accommodationId)
    .maybeSingle()

  if (chatErr) {
    console.error("[agreement-code] chat lookup error:", chatErr.message)
    return { status: "error", error: "Chat history lookup failed" }
  }

  if (!chat) {
    // No chat yet → no booking to mint.
    return { status: "pending", missing: ["a conversation to start the booking"] }
  }

  const msgs = Array.isArray(chat.messages) ? (chat.messages as StoredMessage[]) : []
  const prereqs = extractPrereqs(
    msgs,
    listingMode,
    listingMaxRoommates,
    chat.pending_verification_image_url ?? null,
    options.profileName,
  )

  if (options.authUserId && !chat.pending_verification_image_url) {
    return { status: "pending", missing: ["a verification selfie uploaded to this booking session"] }
  }
  if (options.bookingFlow === "negotiated" && prereqs.occupancy !== null && prereqs.occupancy !== 1) {
    return { status: "pending", missing: ["confirmation you are booking for one person"] }
  }
  if (options.bookingFlow === "negotiated" && Number(listing.max_price) < (prereqs.agreedPrice ?? 0)) {
    return { status: "pending", missing: ["an agreed rent within the advertised price range"] }
  }
  if (prereqs.missing.length > 0) {
    return { status: "pending", missing: prereqs.missing }
  }

  // Reject prices below the listing's secret minimum — keeps the AI honest
  // even if it agreed to a number it shouldn't have.
  if (listingMinPrice > 0 && (prereqs.agreedPrice ?? 0) < listingMinPrice) {
    return {
      status: "pending",
      missing: [
        `a higher agreed price (the secret minimum for this apartment is ₦${listingMinPrice.toLocaleString()} per year)`,
      ],
    }
  }

  // 3) All prereqs met — mint the code, mirroring the negotiate-route logic
  // for solo vs shared bookings.
  const totalPrice = prereqs.agreedPrice!
  const verifiedByName = prereqs.name!
  const occupancy = prereqs.occupancy!
  let maxOccupants = Math.min(listingMaxRoommates, occupancy)

  // Look up this seeker's group_id and any matched partner's group_id, so
  // shared bookings join the partner's existing group instead of creating
  // a duplicate.
  const { data: mySeeker } = options.authUserId ? { data: null } : await db
    .from("roommate_seekers")
    .select("id, group_id, slot_number, matched_with")
    .eq("session_id", roommateSessionId)
    .eq("accommodation_id", accommodationId)
    .maybeSingle()

  let groupId: string | null = mySeeker?.group_id ?? null
  let slotNumber = mySeeker?.slot_number ?? 1
  const mintedBase = await mintUniqueCodeBase(db)
  let finalGroupCode: string = mintedBase

  if (!groupId && mySeeker?.matched_with) {
    const { data: partnerSeeker } = await db
      .from("roommate_seekers")
      .select("id, session_id, group_id")
      .eq("id", mySeeker.matched_with)
      .maybeSingle()
    if (partnerSeeker?.group_id) {
      groupId = partnerSeeker.group_id
    } else if (partnerSeeker?.session_id) {
      const { data: partnerCode } = await db
        .from("agreement_codes")
        .select("group_id")
        .eq("session_id", partnerSeeker.session_id)
        .eq("accommodation_id", accommodationId)
        .maybeSingle()
      if (partnerCode?.group_id) groupId = partnerCode.group_id
    }
  }

  if (groupId) {
    const { data: existingGroup, error: groupLookupError } = await db
      .from("booking_groups")
      .select("group_code, max_occupants, current_occupants, total_price")
      .eq("id", groupId)
      .maybeSingle()
    if (groupLookupError) {
      console.error("[agreement-code] booking group lookup error:", groupLookupError.message)
      return { status: "error", error: "Failed to load booking group" }
    }
    if (existingGroup) {
      const groupMaxOccupants = Math.max(1, Math.min(4, Number(existingGroup.max_occupants ?? 1)))
      const currentOccupants = Number(existingGroup.current_occupants ?? 0)
      const groupPrice = Number(existingGroup.total_price ?? 0)
      if (groupMaxOccupants !== maxOccupants || (groupPrice > 0 && groupPrice !== totalPrice)) {
        groupId = null
      } else {
        if (currentOccupants >= groupMaxOccupants) {
          return { status: "pending", missing: ["an available booking slot for this roommate match"] }
        }
        maxOccupants = groupMaxOccupants
        finalGroupCode = existingGroup.group_code
        slotNumber = currentOccupants + 1
        const { error: groupUpdateError } = await db
          .from("booking_groups")
          .update({
            current_occupants: slotNumber,
            status: slotNumber >= groupMaxOccupants ? "complete" : "forming",
            updated_at: new Date().toISOString(),
            ...(groupPrice <= 0 ? { total_price: totalPrice } : {}),
          })
          .eq("id", groupId)
        if (groupUpdateError) {
          console.error("[agreement-code] booking group update error:", groupUpdateError.message)
          return { status: "error", error: "Failed to update booking group" }
        }
        if (mySeeker?.id) {
          const { error: seekerUpdateError } = await db
            .from("roommate_seekers")
            .update({ group_id: groupId, slot_number: slotNumber })
            .eq("id", mySeeker.id)
          if (seekerUpdateError) {
            console.error("[agreement-code] roommate seeker update error:", seekerUpdateError.message)
            return { status: "error", error: "Failed to update roommate booking" }
          }
        }
      }
    } else {
      groupId = null
    }
  }

  if (!groupId) {
    const { data: newGroup, error: groupErr } = await db
      .from("booking_groups")
      .insert({
        group_code: mintedBase,
        accommodation_id: accommodationId,
        accommodation_name: listing.name,
        total_price: totalPrice,
        max_occupants: maxOccupants,
        current_occupants: 1,
        status: maxOccupants === 1 ? "complete" : "forming",
      })
      .select("id")
      .single()
    if (groupErr || !newGroup) {
      console.error("[agreement-code] booking_groups insert error:", groupErr?.message)
      return { status: "error", error: "Failed to create booking group" }
    }
    groupId = newGroup.id
    slotNumber = 1
    if (mySeeker?.id) {
      const { error: seekerUpdateError } = await db
        .from("roommate_seekers")
        .update({ group_id: newGroup.id, slot_number: 1 })
        .eq("id", mySeeker.id)
      if (seekerUpdateError) {
        console.error("[agreement-code] roommate seeker update error:", seekerUpdateError.message)
        return { status: "error", error: "Failed to update roommate booking" }
      }
    }
  }

  const shareAmount = Math.floor(totalPrice / maxOccupants) +
    (slotNumber <= totalPrice % maxOccupants ? 1 : 0)
  const personCode = maxOccupants === 1 ? finalGroupCode : `${finalGroupCode}-${slotNumber}`

  const { data: insertedCode, error: codeErr } = await db
    .from("agreement_codes")
    .insert({
      code: personCode,
      session_id: sessionId,
      auth_user_id: options.authUserId ?? null,
      accommodation_id: accommodationId,
      accommodation_name: listing.name,
      negotiated_price: totalPrice,
      status: "active",
      verified_by_name: verifiedByName,
      group_id: groupId,
      slot_number: slotNumber,
      share_amount: shareAmount,
      payment_status: "unpaid",
      occupant_name: verifiedByName,
      ...(options.payerEmail ? { occupant_email: options.payerEmail } : {}),
      verification_image_url: prereqs.imageUrl,
    })
    .select("id")
    .single()

  if (codeErr || !insertedCode) {
    // Race recovery: another concurrent request already minted the code for
    // this (session, accommodation). Postgres unique constraint code 23505.
    // Re-read the row that won the race and return THAT instead of erroring.
    const isUniqueViolation =
      codeErr?.code === "23505" ||
      (codeErr?.message ?? "").toLowerCase().includes("uniq_agreement_codes_session_accommodation_active") ||
      (codeErr?.message ?? "").toLowerCase().includes("duplicate key")
    if (isUniqueViolation) {
      console.log(
        "[agreement-code] unique-violation race detected, re-fetching winner for session:",
        sessionId,
      )
      const { data: winner } = await db
        .from("agreement_codes")
        .select(
          "id, code, share_amount, negotiated_price, status, payment_status, group_id, occupant_name, occupant_email, auth_user_id",
        )
        .eq("session_id", sessionId)
        .eq("accommodation_id", accommodationId)
        .neq("status", "expired")
        .neq("payment_status", "expired")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
      if (winner && (winner.auth_user_id ?? null) === (options.authUserId ?? null)) {
        let winnerGroupCode = winner.code
        let winnerMaxOccupants = 1
        if (winner.group_id) {
          const { data: grp } = await db
            .from("booking_groups")
            .select("group_code, max_occupants")
            .eq("id", winner.group_id)
            .single()
          if (grp) {
            winnerGroupCode = grp.group_code
            winnerMaxOccupants = Math.max(1, Math.min(4, Number(grp.max_occupants ?? 1)))
          }
        }
        const winnerTotal = Number(winner.negotiated_price ?? 0)
        const winnerShare = Number(winner.share_amount ?? 0)
        return {
          status: "ready",
          code: winner.code,
          groupCode: winnerGroupCode,
          url: bookingUrl(winner.code),
          sharePrice: winnerShare > 0 ? winnerShare : winnerTotal,
          totalPrice: winnerTotal,
          maxOccupants: winnerMaxOccupants,
          verifiedByName: winner.occupant_name ?? "",
          payerEmail: winner.occupant_email ?? "",
          bookingId: winner.id,
          paymentStatus: (winner.payment_status as "unpaid" | "paid" | "expired") ?? "unpaid",
        }
      }
    }
    console.error("[agreement-code] agreement_codes insert error:", codeErr?.message)
    return { status: "error", error: "Failed to save agreement code" }
  }

  // First slot of a shared booking carries the verification image to the group.
  if (groupId && prereqs.imageUrl && slotNumber === 1) {
    await db
      .from("booking_groups")
      .update({ primary_verification_image_url: prereqs.imageUrl })
      .eq("id", groupId)
  }

  // Clear pending image so future fetches don't double-attach.
  if (prereqs.imageUrl) {
    await db
      .from("chat_histories")
      .update({ pending_verification_image_url: null })
      .eq("session_id", sessionId)
      .eq("accommodation_id", accommodationId)
  }

  // Sync the chat_histories pointer columns so the booking page + admin tab
  // light up immediately without waiting for a re-fetch.
  await db
    .from("chat_histories")
    .update({
      agreement_code: personCode,
      agreed_price: totalPrice,
      updated_at: new Date().toISOString(),
    })
    .eq("session_id", sessionId)
    .eq("accommodation_id", accommodationId)

  // Lock the price and bring the human lister (agent) into the chat (Phase 2).
  // Best-effort: never block code minting on notification/phase failures.
  try {
    await activateAgentPhase({
      sessionId,
      accommodationId,
      personCode,
      agreedPrice: totalPrice,
      studentName: verifiedByName,
    })
  } catch (err) {
    console.error("[agreement-code] activateAgentPhase failed:", err)
  }

  return {
    status: "ready",
    code: personCode,
    groupCode: finalGroupCode,
    url: bookingUrl(personCode),
    sharePrice: maxOccupants > 1 ? shareAmount : totalPrice,
    totalPrice,
    maxOccupants,
    verifiedByName,
    payerEmail: options.payerEmail ?? "",
    bookingId: insertedCode.id,
    paymentStatus: "unpaid",
  }
}
