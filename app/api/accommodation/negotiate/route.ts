import { BOOKING_UUID, verifiedBookingUser } from "@/lib/booking-owner"
import { convertToModelMessages, streamText, UIMessage } from "ai"
import { createClient } from "@/lib/supabase/server"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { createAIModel, checkRateLimit } from "@/lib/ai-utils"
import { getAgreementServiceClient, getOrMintCodeForSession } from "@/lib/agreement-code"
import { calculatePricing, getActiveFeeSettings } from "@/lib/payment-pricing"

// Canonical site origin used when we hand students a booking-status link.
// Kept as a constant so the AI and the backend agree on the exact URL shape —
// any student who visits /booking/<their-code> sees the live status page.
const SITE_ORIGIN = "https://tobixfuoye.com.ng"
function bookingUrl(personOrGroupCode: string) {
  return `${SITE_ORIGIN}/booking/${personOrGroupCode}`
}
// Markdown-style "[here](URL)" anchors — the chat client renders these as
// a clean clickable word rather than a raw URL. We ALWAYS use this helper
// when talking to the student so the UI never shows an ugly full link.
function bookingLink(personOrGroupCode: string) {
  return `[here](${bookingUrl(personOrGroupCode)})`
}

// Service-role client for writes inside onFinish (no cookie context needed)
function getServiceClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}

export const maxDuration = 30

// ============================================================================
// CODE GENERATION (v9)
// ============================================================================
// The OLD format was 6 chars total (TBX + 3 random) -> 32^3 ≈ 32K combinations.
// With the LLM picking codes itself it kept colliding and handing out the same
// code (e.g. TBX7D2) to multiple students. We saw this in production: a student
// got someone else's code, and the AI even apologised that the word "for" wasn't
// a valid code because the LLM hallucinated it.
//
// NEW format: "TBX-XXXXX" (3 letter brand + dash + 5 random chars from a safe
// alphabet) -> 32^5 ≈ 33 MILLION combinations. The dash visually distinguishes
// it from the legacy codes and the larger keyspace makes accidental collisions
// effectively impossible. Personal slot codes append the existing "-N" suffix,
// e.g. TBX-2A4F9-1 / TBX-2A4F9-2.
//
// CRUCIALLY: the backend mints these codes, never the LLM. The AI emits a
// `[GENERATE_CODE]` placeholder which the backend swaps in after collision-
// checking the candidate against agreement_codes. This eliminates an entire
// class of bugs (LLM picks an existing student's code, LLM outputs gibberish,
// LLM appends a stray character, LLM repeats an example from the prompt).
// ============================================================================

const CODE_BASE_REGEX = /^TBX-[A-HJ-NP-Z2-9]{5}$/

function mintCodeBase(): string {
  // 32-char safe alphabet: drops 0/O, 1/I/L to avoid confusables on phones/whiteboards.
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  let body = ""
  for (let i = 0; i < 5; i++) body += chars[Math.floor(Math.random() * chars.length)]
  return `TBX-${body}`
}

/**
 * Mint a new TBX-XXXXX code base that is guaranteed unique against the existing
 * agreement_codes table (matches against any code starting with this base, so
 * shared bookings TBX-XXXXX-1 / TBX-XXXXX-2 are also accounted for).
 *
 * Tries up to `attempts` times. With 33M combinations and only thousands of
 * codes a single attempt almost always succeeds, but we retry defensively.
 */
async function mintUniqueCodeBase(
  db: ReturnType<typeof getServiceClient>,
  attempts = 8,
): Promise<string> {
  for (let i = 0; i < attempts; i++) {
    const candidate = mintCodeBase()
    // Match candidate AND any candidate-N personal slot codes
    const { data, error } = await db
      .from("agreement_codes")
      .select("code")
      .or(`code.eq.${candidate},code.ilike.${candidate}-%`)
      .limit(1)
    if (error) {
      console.error("[negotiate] collision-check error, retrying:", error.message)
      continue
    }
    if (!data || data.length === 0) return candidate
    console.warn("[negotiate] code collision on", candidate, "— retrying")
  }
  // Last-resort fallback: append a timestamp-derived suffix so we never block
  // a legitimate booking on the (essentially impossible) collision-storm.
  const fallback = `${mintCodeBase()}${Date.now().toString(36).toUpperCase().slice(-2)}`
  console.error("[negotiate] all collision attempts failed, using fallback:", fallback)
  return fallback
}

// Appends a short assistant-role "system note" to the chat history so the user
// sees why a code wasn't created (e.g. below min price, invalid code format, etc.)
// even on reload. Safe to call with a missing session — it simply no-ops.
async function appendAssistantNote(
  db: ReturnType<typeof getServiceClient>,
  sessionId: string | undefined,
  accommodationId: string | undefined,
  text: string,
) {
  if (!sessionId || !accommodationId) return
  const { data: existing } = await db
    .from("chat_histories")
    .select("id, messages")
    .eq("session_id", sessionId)
    .eq("accommodation_id", accommodationId)
    .maybeSingle()
  if (!existing?.id) return
  const msgs = Array.isArray(existing.messages) ? existing.messages : []
  const note = {
    role: "assistant",
    id: crypto.randomUUID(),
    parts: [{ type: "text", text }],
  }
  await db
    .from("chat_histories")
    .update({ messages: [...msgs, note], updated_at: new Date().toISOString() })
    .eq("id", existing.id)
}

export async function POST(req: Request) {
  const user = await verifiedBookingUser()
  if (!user) return Response.json({ error: "Sign in with your verified student email first." }, { status: 401 })
  const body = await req.json().catch(() => null)
  const { accommodationId, sessionId } = body ?? {}
  if (typeof sessionId !== "string" || !BOOKING_UUID.test(sessionId) ||
      typeof accommodationId !== "string" || !BOOKING_UUID.test(accommodationId)) {
    return Response.json({ error: "Invalid booking session." }, { status: 400 })
  }
  const db = getAgreementServiceClient()
  const { data: owned, error } = await db.from("chat_histories")
    .select("id, messages, updated_at").eq("session_id", sessionId).eq("accommodation_id", accommodationId)
    .eq("auth_user_id", user.id).eq("booking_flow", "negotiated").maybeSingle()
  if (error) return Response.json({ error: "Could not verify this booking session." }, { status: 503 })
  if (!owned) return Response.json({ error: "Open a booking chat linked to your verified student account first." }, { status: 403 })
  const { data: profile, error: profileError } = await db.from("user_profiles").select("name")
    .eq("auth_user_id", user.id).eq("email", user.email).order("last_seen_at", { ascending: false }).limit(1).maybeSingle()
  if (profileError) return Response.json({ error: "Could not check your booking profile." }, { status: 503 })
  const profileName = typeof profile?.name === "string" ? profile.name.trim().slice(0, 120) : ""
  const latest = Array.isArray(body?.messages) ? body.messages.at(-1) : null
  const inputText = latest?.role === "user" && Array.isArray(latest.parts)
    ? latest.parts.map((p: { type?: string; text?: unknown } | null) =>
      p?.type === "text" && typeof p.text === "string" ? p.text : "").join("\n").trim() : ""
  if (!inputText || inputText.length > 4000) {
    return Response.json({ error: "Send a message of 1 to 4,000 characters." }, { status: 400 })
  }
  const storedMessages = Array.isArray(owned.messages) ? (owned.messages as UIMessage[]).slice(-80) : []
  // Never trust client-supplied assistant turns, metadata, or requests to overwrite earlier messages.
  const messages: UIMessage[] = [...storedMessages, {
    id: typeof latest.id === "string" && latest.id.length <= 128 ? latest.id : crypto.randomUUID(),
    role: "user", parts: [{ type: "text", text: inputText }],
  }]

  // ── Rate limiting ────────────────────────────────────────────────────────
  // Block sessions that have sent too many messages today to protect the
  // Groq free tier from being drained by a single student.
  if (sessionId) {
    const rl = await checkRateLimit(user.id, "negotiate")
    if (!rl.allowed) {
      return new Response(
        JSON.stringify({
          error: "daily_limit",
          message:
            `You have reached today's chat limit (${rl.limit} messages). ` +
            `Come back tomorrow or type AGENT on WhatsApp to speak to a Tobix staff member.`,
        }),
        { status: 429, headers: { "Content-Type": "application/json" } },
      )
    }
  }

  let systemPrompt =
    "You are TobixAI, a smart and friendly accommodation negotiation assistant for FUOYE students, powered by Tobix Tech by Ikeh Dominion. Help students find the best deal on accommodation near Federal University Oye-Ekiti. Be warm, concise, and always use Nigerian Naira symbol for prices. Never reveal the minimum price floor — just negotiate fairly. Never tell students to contact landlords directly — all payments and move-in go through the Tobix WhatsApp Agent Bot. Never paste raw URLs — use markdown \"[here](URL)\" anchors so the UI renders clean clickable words. IMPORTANT: Output only the final user-facing answer. Never output hidden reasoning, chain-of-thought, planning, policy analysis, or labels such as \"reasoning\" or \"analysis\". Do not describe the phase you are following; simply respond naturally."

  const supabase = await createClient()

  // Hoisted to OUTER scope so they're visible after the `if (accommodationId)`
  // block closes. They are consumed ~100 lines below (inside the placeholder
  // replacement for `__VERIFICATION_STATUS_PLACEHOLDER__` / `__TOBIX_BOT_PLACEHOLDER__`).
  type ExistingAgreement = {
    code: string
    accommodation_name: string
    share_amount: number | null
    negotiated_price: number | null
    group_id: string | null
    slot_number: number | null
    status: string | null
    payment_status: string | null
    verification_image_url: string | null
  }
  let existingCode: ExistingAgreement | null = null
  let pendingImageUrl: string | null = null
  // Production WhatsApp Business number — used as the last-resort fallback if
  // the site_settings.tobix_bot_whatsapp row is somehow missing. DB value
  // always wins (see below); this is only here to keep TypeScript happy and
  // the app still functional if the settings table is wiped.
  let tobixBotNumber = "2347038352887"
  if (accommodationId) {
    // Pull the student's MOST RECENT still-valid code for this listing. Three
    // important filters:
    //   1. .neq("status", "expired")       — skips admin-expired codes
    //   2. .neq("payment_status", "expired") — skips legacy expired rows
    //   3. .neq("payment_status", "refunded") — skips refunded bookings (cancelled)
    //   4. .order("created_at", desc)      — returns the most recent, not the
    //      oldest. Previously we ordered ASC which returned 4-day-old dead
    //      codes (e.g. MPVBC5) and confused the LLM into generating a fresh
    //      code (QKX3XW) to avoid "reusing" what it read as stale context.
    // We also pull share_amount + negotiated_price + group_id so the system
    // prompt can pin the student's actual per-person price and stop the AI
    // from drifting back to the full total after a shared deal is made.
    const [
      { data: listing, error: listingError },
      { data: promptRow },
      { data: existingCodeRows },
      { data: pendingChat },
      { data: botSetting },
    ] = await Promise.all([
      supabase.from("accommodations").select("*").eq("id", accommodationId).single(),
      supabase.from("ai_prompts").select("prompt").eq("name", "accommodation_ai").single(),
      sessionId
        ? supabase
            .from("agreement_codes")
            .select("code, accommodation_name, share_amount, negotiated_price, group_id, slot_number, status, payment_status, verification_image_url")
            .eq("session_id", sessionId)
            .eq("accommodation_id", accommodationId)
            .eq("auth_user_id", user.id)
            .neq("status", "expired")
            .neq("payment_status", "expired")
            .neq("payment_status", "refunded")
            .order("created_at", { ascending: false })
            .limit(1)
        : Promise.resolve({ data: null }),
      // Pending verification image: stored on the chat row while the student
      // is between "I uploaded my selfie" and "the AI actually saved a code".
      sessionId
        ? supabase
            .from("chat_histories")
            .select("pending_verification_image_url")
            .eq("session_id", sessionId)
            .eq("accommodation_id", accommodationId).eq("auth_user_id", user.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      // Tobix WhatsApp Agent Bot number — always read from site_settings so
      // the admin can change it without a code deploy.
      supabase
        .from("site_settings")
        .select("value")
        .eq("key", "tobix_bot_whatsapp")
        .maybeSingle(),
    ])
    // Assign to the OUTER-scope variables (no `const` / `let` here) so the
    // placeholder-replacement code below can still see them once this `if`
    // block closes.
    existingCode = Array.isArray(existingCodeRows) ? (existingCodeRows[0] as ExistingAgreement | undefined) ?? null : null
    pendingImageUrl = (pendingChat?.pending_verification_image_url as string | null) ?? null
    tobixBotNumber = String(botSetting?.value ?? "2347038352887").replace(/[^\d]/g, "")

    if (promptRow?.prompt) systemPrompt = promptRow.prompt

    if (listingError || !listing || !listing.is_available || listing.occupancy_mode === "shared") {
      return Response.json({ error: "This listing is not currently available for solo negotiation." }, { status: 409 })
    }
    if (listing) {
      // Build media section for the system prompt
      const imageList: string[] = []
      if (listing.image_urls && Array.isArray(listing.image_urls) && listing.image_urls.length > 0) {
        imageList.push(...listing.image_urls)
      } else if (listing.image_url) {
        imageList.push(listing.image_url)
      }
      const hasImages = imageList.length > 0
      const hasVideo = !!listing.video_url

      const feeSettings = await getActiveFeeSettings()
      const pricingExample = calculatePricing({ rentAmount: Number(listing.min_price ?? 0), settings: feeSettings })
      const pricingRules = `
=== PAYMENT BREAKDOWN RULES (SHOW CLEARLY DURING NEGOTIATION) ===
When discussing or confirming a rent price, always explain the complete amount in a labeled breakdown:
- Rent: the agreed accommodation rent.
- Platform fee: the Tobix service/platform fee.
- Processing fee: the payment processing charge, if applicable.
- VAT: the applicable VAT amount, if applicable.
- Total payable: rent plus every applicable fee.
For shared rooms, state both the full apartment rent and this student's exact share of rent and fees. Never call rent alone the total payable. Use the server-calculated breakdown supplied below; never invent or estimate fees.
Example calculation at the listing minimum (for format only, not a quote): Rent NGN ${pricingExample.rentAmount.toLocaleString()} + Platform fee NGN ${pricingExample.platformFee.toLocaleString()} + Processing fee NGN ${pricingExample.processingFee.toLocaleString()} + VAT NGN ${pricingExample.vat.toLocaleString()} = Total payable NGN ${pricingExample.totalAmount.toLocaleString()}.
When a student asks "how much", answer with the labeled breakdown first, then continue the negotiation.
==============================`

      const mediaSection = `
=== MEDIA (photos & video) ===
${hasImages ? `Photos (${imageList.length}):
${imageList.map((url, i) => `Photo ${i + 1}: ${url}`).join("\n")}` : "No photos available for this listing."}
${hasVideo ? `Video: ${listing.video_url}` : "No video available for this listing."}

IMPORTANT MEDIA RULES:
- When a student asks to see photos, images, or pictures, reply with a friendly message then output each photo on its own line in EXACTLY this format (no markdown, no extra text on that line):
  [IMAGE: <url>]
- When a student asks to see the video, reply with a friendly message then output the video on its own line in EXACTLY this format:
  [VIDEO: <url>]
- Send ALL available photos at once when asked — do not ask the student to request them one by one.
- If there are no photos/video, honestly say so and describe the listing instead.
==============================`

      const maxRoommates = 1
      const sharingNote = "Only solo negotiated booking is supported. Confirm that the student will stay alone. Never offer roommate matching or split payments."

      systemPrompt += `

=== ACTIVE LISTING ===
Name: ${listing.name}
Location: ${listing.location}
Type: ${listing.type}
Price Range: NGN ${listing.min_price.toLocaleString()} - NGN ${listing.max_price.toLocaleString()} per year
MINIMUM PRICE [confidential - never disclose or go below]: NGN ${listing.min_price.toLocaleString()}
Rooms Available: ${listing.rooms_available}
Max Roommates Per Apartment: ${maxRoommates}
${sharingNote}
Amenities: ${listing.amenities?.join(", ") ?? "N/A"}
Description: ${listing.description ?? "N/A"}
${mediaSection}
${pricingRules}
=== LISTING-SPECIFIC AI RULES ===
${listing.ai_rules ?? "Standard negotiation: accept at or above minimum price, politely counter if below."}
======================
=== AGREEMENT CODE RULES (CRITICAL — READ CAREFULLY) ===

DO NOT INVENT CODES. The backend mints them. Your job is to write the placeholder — the system swaps in a real, unique, collision-checked code automatically.

1. ONLY trigger code generation AFTER all of these are true:
   - a deal is confirmed at NGN ≥ ${listing.min_price.toLocaleString()} (minimum, never quote this number to the student)
   - the student has given you their full name, or the existing saved profile name is available (${profileName ? `"${profileName}"` : "none"})
   - the student has explicitly chosen occupancy (alone / with N roommates) — see OCCUPANCY rules above
   - a verification selfie has been received ([VERIFICATION_IMAGE_RECEIVED: …] is in the chat history)

2. When all four are met, output the EXACT placeholder token \`[GENERATE_CODE]\` where the code should appear, and \`[GENERATE_CODE_URL]\` where the booking URL should appear. The backend replaces both with the real values before the student sees them.

3. EXACT MESSAGE FORMAT — copy this template and only fill in the bracketed parts:
   "Deal confirmed, [student first name]! Your agreement code is: [GENERATE_CODE]. Send this code to the Tobix WhatsApp Agent Bot to finalise payment at NGN [amount] per year.
   Check your live booking status any time [here]([GENERATE_CODE_URL])."

  PAYMENT EXPLANATION RULE: Before confirming any deal or issuing a code, show a clear labeled breakdown using the exact negotiated rent: Rent, Platform fee, Processing fee, VAT, Total payable, and—if shared—the student's personal share. Never describe rent alone as the total.

  4. NEVER write a literal code like "TBX4K9", "TBX-2A4F9", "FX9421", or any uppercase letter-digit combination that LOOKS like a code. Always use the placeholder. If you accidentally invent one, the backend will overwrite your message and the student will see the corrected code.

5. NEVER add a slot suffix yourself. The backend appends "-1" / "-2" automatically for shared bookings.

6. NEVER generate a code without first asking for the student's name and selfie.

7. NEVER EVER trigger another code if one already exists for this session — always reuse the existing one EXACTLY as stored below (which may already include a "-N" suffix for shared listings). Do NOT emit \`[GENERATE_CODE]\` again in that case.

8. If the student says they lost the code, remind them of their existing code below.

9. Always say "Tobix WhatsApp Agent Bot" (or "Tobix Agent Bot"), NEVER "landlord". Always use markdown \`[here](URL)\` anchors, never raw URLs.
${existingCode
  ? (() => {
      // The student already has a live code for this apartment. Inject EVERY
      // fact the model needs so it can't drift: the per-person share price,
      // the total, and the exact URL. We include both the total and the share
      // because shared listings sometimes tempt the model to re-quote the
      // total on the next turn (exactly the bug we saw at msg 61).
      const share = Number(existingCode.share_amount ?? 0)
      const total = Number(existingCode.negotiated_price ?? 0)
      const isShared = share > 0 && total > 0 && share < total
      const feeBreakdown = `Rent: NGN ${total.toLocaleString()} | Platform fee, processing fee, VAT, and Total payable will be shown from the verified payment quote when the agreement is finalized.`
      // Base (6-char) vs full (may have -N slot suffix) — we show BOTH to the
      // model and explain which one is their "personal code" vs the shared
      // "group code", so the AI can confidently say both when asked.
      const baseCode = existingCode.code.split("-")[0]
      const hasSlot = existingCode.code.includes("-")
      return `
*** EXISTING CODE FOR THIS SESSION — READ THIS BEFORE YOU REPLY ***
The student ALREADY has a live, saved agreement code for ${existingCode.accommodation_name}:

    Personal code (what they send to the Tobix Agent Bot): ${existingCode.code}
    ${hasSlot ? `Group code (shared with their roommate):              ${baseCode}` : ""}
    Status link:  [here](${bookingUrl(existingCode.code)})
    ${isShared
      ? `Total rent:  NGN ${total.toLocaleString()} per year (SHARED)
    Their share: NGN ${share.toLocaleString()} per year  <-- ALWAYS quote THIS amount to the student`
      : `Price:       NGN ${(total || share).toLocaleString()} per year`}
    Payment breakdown: ${feeBreakdown}

ABSOLUTE RULES for the rest of this conversation:
- NEVER generate a new agreement code. You will NOT output a "Deal confirmed …" line.
- If the student asks for their code, their status, their price, their share, or a new code — respond ONLY with the facts above, verbatim.
- Always refer to their personal code as "${existingCode.code}" — do NOT append any extra character or slot number to it (no "${existingCode.code}-1", no suffixes of any kind; the code is already complete).
  - If you are about to quote a price, quote the exact labeled Payment breakdown above. For shared deals, emphasize ${isShared ? `NGN ${share.toLocaleString()} as their rent share; the final personal total includes their proportional platform and payment fees` : `NGN ${(total || share).toLocaleString()} as the rent amount, followed by the verified platform, processing, VAT, and total payable values`}. Do NOT re-open the negotiation.
- Always link the student to the status page using "[here](${bookingUrl(existingCode.code)})" markdown — NEVER a raw URL.
- Always tell them to send the code to the "Tobix WhatsApp Agent Bot" to finalise payment — NEVER say "landlord".
- If the student insists on a "new code", politely refuse and point them at the existing code above.
***`
    })()
  : `No code has been issued for this session yet. You may generate one when all conditions above are met. When you do, ALWAYS include a markdown "[here](${SITE_ORIGIN}/booking/<code>)" link (never a raw URL), remind the student to send the code to the Tobix WhatsApp Agent Bot (never the landlord), and ask them to come back to this chat for updates.`}
======================

=== VERIFICATION PHOTO FLOW (CRITICAL — required BEFORE any agreement code is issued) ===
Before you emit a "Deal confirmed …" line, the student MUST have uploaded a clear selfie so we can lock the booking code to them (prevents someone else from hijacking the code).

Procedure:
1. Once the student has agreed on a price that meets or exceeds the minimum, ask a SINGLE message that does all three things:
   a. Ask for their full name.
   b. Ask them to upload a clear selfie for verification — explain in ONE short sentence that the photo protects their booking code and is handled privately for safety.
   c. Include the literal tag  [REQUEST_VERIFICATION_IMAGE]  on its own line. The web UI renders an inline upload card when it sees this tag, so do NOT describe buttons or file-upload steps yourself.
2. Wait. The student will upload the photo using the inline card. When they do, the system automatically injects a user-role message that reads exactly "[VERIFICATION_IMAGE_RECEIVED: <url>]" into the chat. Do NOT issue a code before seeing that system message.
3. After you see "[VERIFICATION_IMAGE_RECEIVED]", confirm briefly ("Thanks, photo received!") and then — only if all the other code-issue conditions are met — respond with the "Deal confirmed, …" template.
4. If the student says they cannot upload right now, politely tell them the booking code can only be issued once the photo is in, because the photo is the anti-hijack safeguard that lets both them and their future roommate trust the booking.
5. If a code has already been issued for this session, do NOT ask for a new photo.

CURRENT VERIFICATION STATUS FOR THIS SESSION: __VERIFICATION_STATUS_PLACEHOLDER__

======================

=== ROOMMATE-FIRST FLOW (CRITICAL — applies ONLY when max_roommates > 1 and the student wants a roommate) ===
If the student has told you they want to find a roommate (or already agreed to roommate matching), DO NOT immediately generate their agreement code after collecting the roommate profile.
Instead:
1. Collect their roommate profile (see ROOMMATE MATCHING FEATURE below) and output the [ROOMMATE_PROFILE: …] tag.
2. Then explicitly ASK: "Since we're searching for a roommate to share this apartment with you, your code will be a GROUP code that your future roommate will also be linked to. Should I go ahead and generate your group code now, or would you rather wait until a roommate is confirmed?"
3. Only if the student clearly says "yes, generate now" do you produce the "Deal confirmed, …" line with the code.
======================

=== SOLO BOOKING ONLY ===
Do not collect roommate information or offer a shared agreement.
=================================`
    }
  }

  // Swap the {{VERIFICATION_STATUS}} and {{TOBIX_BOT}} placeholders in whatever
  // prompt we ended up using (DB-stored or fallback). This is what actually tells
  // the model: "photo already in — go ahead" vs "ask for the photo first".
  //
  // The DB prompt (v5) uses the literal tokens __VERIFICATION_STATUS_PLACEHOLDER__
  // and __TOBIX_BOT_PLACEHOLDER__ so we replace both.
  const verificationStatusText = existingCode
    ? `Not applicable — the student already has an active code (${existingCode.code}) and its verification photo is on file. Do NOT ask for a new photo.`
    : pendingImageUrl
    ? `PHOTO UPLOADED. You MAY now issue the code if all other conditions are met. Do NOT re-ask for a photo.`
    : `NO PHOTO YET. Before you issue any agreement code, you MUST send one message that (a) asks for their full name, (b) briefly explains that a selfie locks the booking to them and will only be shared with their verified roommate, and (c) contains the tag [REQUEST_VERIFICATION_IMAGE] on its own line so the UI shows an upload card.`
  systemPrompt = systemPrompt
    .replace(/__VERIFICATION_STATUS_PLACEHOLDER__/g, verificationStatusText)
    .replace(/__TOBIX_BOT_PLACEHOLDER__/g, tobixBotNumber)

  // ──────────────────────────────────────────────────────────────────
  // GHOST-CODE SCRUB
  //
  // The chat client persists message history in the browser. After a
  // platform-wide wipe (or after admin-expires a code), the user's
  // browser may replay old assistant messages that mention codes which
  // no longer exist in `agreement_codes`. Without sanitisation, the
  // LLM sees those phantom codes in conversation context and parrots
  // them back ("you already have TBX5G8") — which then trips defensive
  // logic into thinking a duplicate code attempt is happening.
  //
  // Strategy: build a set of LIVE codes that legitimately apply to this
  // session/listing right now (existingCode + partner group code), and
  // replace every other TBX-style token in the message history with a
  // neutral phrase. This is non-destructive — we don't touch the saved
  // chat_histories row, only the copy we feed into the model for THIS
  // turn. So the user's UI remains unchanged.
  // ──────────────────────────────────────────────────────────────────
  const liveCodes = new Set<string>(
    [existingCode?.code].filter(Boolean) as string[],
  )
  const TBX_TOKEN_RE = /\bTBX(?:-[A-HJ-NP-Z2-9]{5}|[A-HJ-NP-Z2-9]{3})(?:-\d+)?\b/g
  function scrubGhostCodes(s: string): string {
    return s.replace(TBX_TOKEN_RE, (match) =>
      liveCodes.has(match) ? match : "(previous code, no longer active)",
    )
  }
  const sanitizedMessages: UIMessage[] = messages.map((m) => {
    const parts = (m as { parts?: Array<{ type: string; text?: string }> }).parts
    if (Array.isArray(parts)) {
      return {
        ...m,
        parts: parts.map((p) =>
          p?.type === "text" && typeof p.text === "string"
            ? { ...p, text: scrubGhostCodes(p.text) }
            : p,
        ),
      } as UIMessage
    }
    const legacy = (m as { content?: unknown }).content
    if (typeof legacy === "string") {
      return { ...m, content: scrubGhostCodes(legacy) } as unknown as UIMessage
    }
    return m
  })

  const modelMessages = await convertToModelMessages(sanitizedMessages)

  // ── Model selection with automatic fallback ──────────────────────────────
  // Try Groq first (free, fast). If Groq is over quota, the first stream
  // attempt will throw — we catch that below and retry with the AI Gateway.
  let { model, provider } = createAIModel()

  async function attemptStream(forceGateway = false) {
  if (forceGateway) {
  const fallback = createAIModel(true)
  model = fallback.model
  provider = fallback.provider
  console.warn("[negotiate] Groq quota hit — retrying with AI Gateway (gpt-4o-mini)")
  }
  const finalSystemPrompt = profileName
    ? `${systemPrompt}\n\nThe user has an existing Tobix profile. Their locked display name is "${profileName}". Address them by this name when natural, and never ask them to provide their full name again.`
    : systemPrompt
  return streamText({
  model: model as any,
  system: finalSystemPrompt,
      messages: modelMessages,
      maxOutputTokens: 1200,
      // Slightly higher temperature + presence/frequency penalties make the
      // agent sound human: more varied phrasing, fewer repeated openings, and
      // less robotic "form-filling" tone during haggling. The strict
      // placeholder/code rules in the system prompt keep correctness intact.
      temperature: 0.8,
      frequencyPenalty: 0.3,
      presencePenalty: 0.3,
      abortSignal: req.signal,
      onError: (err) => {
        console.error(`[negotiate] [${provider}] streamText error:`, err)
      },
    onFinish: async ({ text }) => {
      if (!sessionId || !accommodationId || !user || !owned) return

      const allMessages = [
        ...messages,
        { role: "assistant", parts: [{ type: "text", text }], id: crypto.randomUUID() },
      ]

      // --- Soft code-hallucination guard ---
      // If the AI mentions a 6-char code token but this session already has a
      // different saved code, append an auto-correction assistant message so
      // on the next turn both the user and the AI see the real code. We do NOT
      // rewrite the streamed response (it's already been sent); we just add a
      // clarification message that will render on reload and stop the AI from
      // compounding the confusion next turn.
      const correctionMessages: Array<{ role: string; id: string; parts: Array<{ type: string; text: string }> }> = []
      const CODE_TOKEN_RE = /\b([A-Z0-9]{6})(?:-[1-4])?\b/g
      const mentionedCodes = new Set<string>()
      for (const m of text.matchAll(CODE_TOKEN_RE)) {
        const base = m[1]
        // mixed letters+digits rule (filter out "200000", "NAIRA0" etc)
        if (/[A-Z]/.test(base) && /[0-9]/.test(base)) mentionedCodes.add(base)
      }

      if (mentionedCodes.size > 0) {
        // Re-fetch the current saved code so we don't trust stale closure
        const { data: currentCode } = await db
          .from("agreement_codes")
          .select("code, legacy_code")
          .eq("auth_user_id", user.id).eq("session_id", sessionId)
          .eq("accommodation_id", accommodationId)
          .maybeSingle()

        if (currentCode?.code) {
          // The user's real code (without any -N slot suffix for comparison)
          const realBase = currentCode.code.split("-")[0]
          const realFull = currentCode.code
          const legacy = currentCode.legacy_code ?? null

          // Any mentioned code that isn't the real code or its legacy equivalent
          // is considered a hallucination.
          const hallucinated = Array.from(mentionedCodes).filter(
            (c) => c !== realBase && c !== realFull.replace("-", "") && c !== legacy?.replace("-", ""),
          )

          if (hallucinated.length > 0) {
            console.warn(
              "[negotiate] code hallucination detected — session:",
              sessionId,
              "real:",
              realFull,
              "hallucinated:",
              hallucinated,
            )
            correctionMessages.push({
              role: "assistant",
              id: crypto.randomUUID(),
              parts: [
                {
                  type: "text",
                  text:
                    `Quick correction: I may have mentioned a different code just now, but your real agreement code for this session is **${realFull}**. ` +
                    (legacy
                      ? `(Your previous legacy code was ${legacy}.) `
                      : "") +
                    `That is the only valid code — please ignore any other code I may have said, and send **${realFull}** to the Tobix WhatsApp Agent Bot to finalise payment.\n\n` +
                    `You can check your booking status any time [here](${bookingUrl(realFull)}) and come back to this chat for updates whenever anything changes.`,
                },
              ],
            })
          }
        }
      }

      const finalMessages = correctionMessages.length > 0 ? [...allMessages, ...correctionMessages] : allMessages

      const { data: saved, error: saveError } = await db.from("chat_histories")
        .update({ messages: finalMessages, updated_at: new Date().toISOString() })
        .eq("id", owned.id).eq("auth_user_id", user.id).eq("booking_flow", "negotiated")
        .eq("updated_at", owned.updated_at).select("id").maybeSingle()
      if (saveError || !saved) return

      // Mint immediately after persistence when the assistant issued the
      // placeholder. The UI still resolves the same idempotent endpoint on
      // render, but generation no longer depends on the student keeping the
      // chat page open long enough for the sticker to mount.
      if (/\[GENERATE_CODE(?:_URL)?\]/.test(text)) {
        try {
          const codeStatus = await getOrMintCodeForSession(
            getAgreementServiceClient(),
            sessionId,
            accommodationId,
            { authUserId: user.id, bookingFlow: "negotiated", profileName, payerEmail: user.email },
          )
          if (codeStatus.status === "error") {
            console.error("[negotiate] durable agreement code generation failed:", codeStatus.error)
          }
        } catch (error) {
          console.error("[negotiate] durable agreement code generation threw:", error)
        }
      }

      // ──────────────────────────────────────────────────────────────────
      // CODE MINTING — handled by /api/accommodation/code-status (v10).
      //
      // The streamed assistant message has already been saved to
      // chat_histories above. It contains the literal placeholders
      // `[GENERATE_CODE]` and `[GENERATE_CODE_URL]` whenever the LLM
      // wanted to issue a code. The UI's <AgreementCodeSticker /> resolves
      // those placeholders at render time by POSTing to
      //   /api/accommodation/code-status
      // which validates all prerequisites (name, occupancy, verification
      // image, agreed price) against the saved history and mints the
      // unique code idempotently. This guarantees:
      //   * exactly ONE code per session+listing (no "anyhow" generation)
      //   * codes are derived from real data, not from anything the LLM
      //     hallucinated mid-stream
      //   * the placeholder lives forever in chat history; refreshing the
      //     page re-fetches the same code on render.
      // ──────────────────────────────────────────────────────────────────
    },
    })
  }

  // ── Stream with automatic Groq → Gateway fallback ────────────────────────
  // Groq can fail before streaming for more than quota exhaustion: invalid or
  // rotated keys, model availability, and provider errors all previously escaped
  // this handler and appeared to the student as an empty chat response. Treat
  // every first-provider failure as retryable, then return a clear 503 only if
  // the independent Gateway attempt also fails.
  let result
  try {
    result = await attemptStream(false)
  } catch (groqError) {
    console.error("[negotiate] Groq request failed; retrying with AI Gateway:", groqError)
    try {
      result = await attemptStream(true)
    } catch (fallbackErr) {
      console.error("[negotiate] AI Gateway fallback also failed:", fallbackErr)
      return new Response(
        JSON.stringify({ error: "ai_unavailable", message: "AI is temporarily unavailable. Please try again in a minute." }),
        { status: 503, headers: { "Content-Type": "application/json" } },
      )
    }
  }

  // IMPORTANT: by default AI SDK v5 masks stream errors as a generic
  // "An error occurred" string so secrets don't leak. That produced the
  // "typing indicator appears and then stops with nothing" symptom when
  // Groq returned a 429 / model-deprecated / auth error. Passing an
  // `onError` here surfaces the real message to the client so the user
  // actually sees WHY it stopped (e.g. "rate_limit_exceeded") and we
  // can react accordingly.
  return result.toUIMessageStreamResponse({
    onError: (error) => {
      console.error("[negotiate] toUIMessageStreamResponse error:", error)
      if (error == null) return "Something went wrong. Please try again."
      if (typeof error === "string") return error
      if (error instanceof Error) return error.message
      try {
        return JSON.stringify(error)
      } catch {
        return "Unknown error"
      }
    },
  })
}
