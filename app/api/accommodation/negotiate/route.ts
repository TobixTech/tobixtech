import { convertToModelMessages, streamText, UIMessage } from "ai"
import { createClient } from "@/lib/supabase/server"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { createAIModel, checkRateLimit, isGroqQuotaError } from "@/lib/ai-utils"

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
  const body = await req.json()
  const messages: UIMessage[] = body.messages ?? []
  const accommodationId: string | undefined = body.accommodationId
  const sessionId: string | undefined = body.sessionId

  // ── Rate limiting ────────────────────────────────────────────────────────
  // Block sessions that have sent too many messages today to protect the
  // Groq free tier from being drained by a single student.
  if (sessionId) {
    const rl = await checkRateLimit(sessionId, "negotiate")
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
    "You are TobixAI, a smart and friendly accommodation negotiation assistant for FUOYE students, powered by Tobix Tech by Ikeh Dominion. Help students find the best deal on accommodation near Federal University Oye-Ekiti. Be warm, concise, and always use Nigerian Naira symbol for prices. Never reveal the minimum price floor — just negotiate fairly. Never tell students to contact landlords directly — all payments and move-in go through the Tobix WhatsApp Agent Bot. Never paste raw URLs — use markdown \"[here](URL)\" anchors so the UI renders clean clickable words."

  const supabase = await createClient()

  // Hoisted to OUTER scope so they're visible after the `if (accommodationId)`
  // block closes. They are consumed ~100 lines below (inside the placeholder
  // replacement for `__VERIFICATION_STATUS_PLACEHOLDER__` / `__TOBIX_BOT_PLACEHOLDER__`)
  // and previously being block-scoped inside the `if` threw
  // `ReferenceError: existingCode is not defined` at runtime whenever the
  // replacement code actually ran — the exact 500 we were seeing on Vercel.
  let existingCode:
    | {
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
    | null = null
  let pendingImageUrl: string | null = null
  // Production WhatsApp Business number — used as the last-resort fallback if
  // the site_settings.tobix_bot_whatsapp row is somehow missing. DB value
  // always wins (see below); this is only here to keep TypeScript happy and
  // the app still functional if the settings table is wiped.
  let tobixBotNumber = "2347038352887"
  // Hoisted alongside `existingCode` for the same reason: it's read inside the
  // placeholder-replacement block AND inside the onFinish handler far below
  // the `if (listing)` block where it's computed. Previously block-scoped,
  // which threw `ReferenceError: partnerExistingGroupCode is not defined` at
  // runtime whenever the placeholder replacement actually executed.
  let partnerExistingGroupCode: string | null = null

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
      { data: listing },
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
            .eq("accommodation_id", accommodationId)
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
    existingCode = Array.isArray(existingCodeRows) ? (existingCodeRows[0] as typeof existingCode) ?? null : null
    pendingImageUrl = (pendingChat?.pending_verification_image_url as string | null) ?? null
    tobixBotNumber = String(botSetting?.value ?? "2347038352887").replace(/[^\d]/g, "")

    if (promptRow?.prompt) systemPrompt = promptRow.prompt

    // Fetch real roommate seekers for this apartment (seeking status only, exclude current session)
    const { data: currentSeekers } = await supabase
      .from("roommate_seekers")
      .select("id, full_name, faculty, department, level, gender, tribe, religion, language, open_to_other_tribes, open_to_other_religions, sleep_schedule, study_preference, status")
      .eq("accommodation_id", accommodationId)
      .eq("status", "seeking")
      .neq("session_id", sessionId ?? "")
      .limit(10)

    // Check if the current session already has a seeker registered (for match status awareness)
    const { data: mySeeker } = sessionId ? await supabase
      .from("roommate_seekers")
      .select("id, status, matched_with, user_consent, partner_consent")
      .eq("session_id", sessionId)
      .eq("accommodation_id", accommodationId)
      .maybeSingle() : { data: null }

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

      const maxRoommates = Math.max(1, Math.min(4, Number(listing.max_roommates ?? 1)))
      // Admin-controlled flag — 'solo' | 'shared' | 'both'. Defaults to 'both'
      // for legacy rows. The AI must obey this strictly. The previous behavior
      // (infer from max_roommates only) caused students on flexible listings
      // to get auto-shared and on shared-only listings to be quoted solo prices.
      const occupancyMode: "solo" | "shared" | "both" =
        (listing as { occupancy_mode?: string })?.occupancy_mode === "solo"
          ? "solo"
          : (listing as { occupancy_mode?: string })?.occupancy_mode === "shared"
            ? "shared"
            : "both"

      let sharingNote: string
      if (occupancyMode === "solo" || maxRoommates <= 1) {
        sharingNote = `OCCUPANCY MODE: SOLO ONLY.
This apartment is for ONE person. Do NOT offer splitting, roommates, or merging. If the student asks for a roommate, politely explain this listing is solo only and offer to show other listings that allow sharing. Do NOT proceed to code generation if the student insists on sharing — instead, end the negotiation gracefully.`
      } else if (occupancyMode === "shared") {
        sharingNote = `OCCUPANCY MODE: SHARED ONLY (up to ${maxRoommates} students).
This apartment must be booked with roommates — solo bookings are not allowed. The negotiated price is the TOTAL per year, split equally between roommates. ALWAYS ask the student how many roommates they will share with (1, 2, or up to ${maxRoommates - 1}). If the student wants to stay alone, kindly tell them this listing requires sharing and offer to show solo-friendly listings instead.`
      } else {
        sharingNote = `OCCUPANCY MODE: FLEXIBLE — student chooses (up to ${maxRoommates} total).
This apartment can be booked solo OR shared. The student MUST clearly tell you their preference before you generate a code. Ask EXPLICITLY: "Will you be staying alone, or with 1, 2 or 3 roommates?" Do not assume. If they say "alone" / "just me" / "solo": treat as solo, code has NO suffix, full price is theirs. If they say "with N roommates": code gets a -1 slot suffix, price splits ${maxRoommates}-ways or based on their choice. NEVER auto-default — always confirm.`
      }

      // Does this session already have a matched roommate partner with a code
      // for the same listing? If yes, the AI should know not to issue a new
      // independent code but to use the shared group code instead.
      // (Declaration hoisted to outer scope above — assign only here.)
      if (sessionId) {
        const { data: mine } = await supabase
          .from("roommate_seekers")
          .select("matched_with, group_id, status")
          .eq("session_id", sessionId)
          .eq("accommodation_id", accommodationId)
          .maybeSingle()

        // Source 1: direct group on my own seeker row (admin-matched case)
        let foundGroupId = mine?.group_id ?? null

        // Source 2: partner's group_id (partner negotiated first and already has a code)
        if (!foundGroupId && mine?.matched_with) {
          const { data: partnerSeeker } = await supabase
            .from("roommate_seekers")
            .select("group_id, session_id")
            .eq("id", mine.matched_with)
            .maybeSingle()
          if (partnerSeeker?.group_id) {
            foundGroupId = partnerSeeker.group_id
          } else if (partnerSeeker?.session_id) {
            const { data: partnerCode } = await supabase
              .from("agreement_codes")
              .select("group_id")
              .eq("session_id", partnerSeeker.session_id)
              .eq("accommodation_id", accommodationId)
              .maybeSingle()
            if (partnerCode?.group_id) foundGroupId = partnerCode.group_id
          }
        }

        if (foundGroupId) {
          const { data: g } = await supabase
            .from("booking_groups")
            .select("group_code")
            .eq("id", foundGroupId)
            .maybeSingle()
          partnerExistingGroupCode = g?.group_code ?? null
        }
      }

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
=== LISTING-SPECIFIC AI RULES ===
${listing.ai_rules ?? "Standard negotiation: accept at or above minimum price, politely counter if below."}
======================
=== AGREEMENT CODE RULES (CRITICAL — READ CAREFULLY) ===

DO NOT INVENT CODES. The backend mints them. Your job is to write the placeholder — the system swaps in a real, unique, collision-checked code automatically.

1. ONLY trigger code generation AFTER all of these are true:
   - a deal is confirmed at NGN ≥ ${listing.min_price.toLocaleString()} (minimum, never quote this number to the student)
   - the student has given you their full name
   - the student has explicitly chosen occupancy (alone / with N roommates) — see OCCUPANCY rules above
   - a verification selfie has been received ([VERIFICATION_IMAGE_RECEIVED: …] is in the chat history)

2. When all four are met, output the EXACT placeholder token \`[GENERATE_CODE]\` where the code should appear, and \`[GENERATE_CODE_URL]\` where the booking URL should appear. The backend replaces both with the real values before the student sees them.

3. EXACT MESSAGE FORMAT — copy this template and only fill in the bracketed parts:
   "Deal confirmed, [student first name]! Your agreement code is: [GENERATE_CODE]. Send this code to the Tobix WhatsApp Agent Bot to finalise payment at NGN [amount] per year.
   Check your live booking status any time [here]([GENERATE_CODE_URL])."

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

ABSOLUTE RULES for the rest of this conversation:
- NEVER generate a new agreement code. You will NOT output a "Deal confirmed …" line.
- If the student asks for their code, their status, their price, their share, or a new code — respond ONLY with the facts above, verbatim.
- Always refer to their personal code as "${existingCode.code}" — do NOT append any extra character or slot number to it (no "${existingCode.code}-1", no suffixes of any kind; the code is already complete).
- If you are about to quote a price, quote ${isShared ? `NGN ${share.toLocaleString()} (their SHARE, not the ${total.toLocaleString()} total)` : `NGN ${(total || share).toLocaleString()}`}. Do NOT re-open the negotiation.
- Always link the student to the status page using "[here](${bookingUrl(existingCode.code)})" markdown — NEVER a raw URL.
- Always tell them to send the code to the "Tobix WhatsApp Agent Bot" to finalise payment — NEVER say "landlord".
- If the student insists on a "new code", politely refuse and point them at the existing code above.
***`
    })()
  : partnerExistingGroupCode
  ? `\n*** YOUR MATCHED ROOMMATE ALREADY HAS A GROUP CODE: ${partnerExistingGroupCode} — when you finally generate a code for this student, you MUST output EXACTLY the 6-char base code: ${partnerExistingGroupCode} (no slot suffix, no extra characters). The system will automatically add a slot suffix (e.g. ${partnerExistingGroupCode}-2) and link this student to the same booking group. After the code is confirmed, tell the student their personal code is ${partnerExistingGroupCode}-[slot] and their group code is ${partnerExistingGroupCode}, and link the status page using [here](${bookingUrl(partnerExistingGroupCode)}). Always say "Tobix WhatsApp Agent Bot" — never "landlord". ***`
  : `No code has been issued for this session yet. You may generate one when all conditions above are met. When you do, ALWAYS include a markdown "[here](${SITE_ORIGIN}/booking/<code>)" link (never a raw URL), remind the student to send the code to the Tobix WhatsApp Agent Bot (never the landlord), and ask them to come back to this chat for updates.`}
======================

=== VERIFICATION PHOTO FLOW (CRITICAL — required BEFORE any agreement code is issued) ===
Before you emit a "Deal confirmed …" line, the student MUST have uploaded a clear selfie so we can lock the booking code to them (prevents someone else from hijacking the code).

Procedure:
1. Once the student has agreed on a price that meets or exceeds the minimum, ask a SINGLE message that does all three things:
   a. Ask for their full name.
   b. Ask them to upload a clear selfie for verification — explain in ONE short sentence that the photo protects their booking code and will only be shared with their verified roommate for safety.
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
4. If the student has already been matched with a partner (see "YOUR MATCHED ROOMMATE ALREADY HAS A GROUP CODE" above), you MUST reuse that group code — the system will merge both students into the same booking group automatically.
5. If the student has NO match yet and chooses to generate, the code you output becomes the group code. When a roommate is later matched and agrees, their code will automatically be linked to the same group.
======================

=== ROOMMATE MATCHING FEATURE ===
PURPOSE: Help students find compatible roommates to split accommodation costs.
This apartment supports up to ${maxRoommates} occupant${maxRoommates > 1 ? "s" : ""} total.
${maxRoommates > 1
  ? `If the student joins with roommates, the agreed total is split into ${maxRoommates} equal shares (one per slot). Each roommate gets their OWN agreement code so they can pay their share separately.`
  : "This is a solo listing — do NOT offer roommate matching for it."}

WHEN TO BRING IT UP${maxRoommates === 1 ? " (SKIP — solo listing)" : ""}:
- Early (within the first 2-3 messages): Casually mention "By the way, do you have a roommate or would you like me to help find one to split the cost?"
- After a deal is confirmed: Bring it up again "Since you sealed the deal, would you like me to register you on our roommate finder so another interested student can share this room and split costs with you?"

CURRENT USER ROOMMATE STATUS:
${mySeeker
  ? mySeeker.status === "matched"
    ? `You are already matched with a roommate. Your consent: ${mySeeker.user_consent}. Their consent: ${mySeeker.partner_consent}.`
    : mySeeker.status === "seeking"
    ? "You are already registered as seeking a roommate for this apartment."
    : `Your status: ${mySeeker.status}`
  : "Not yet registered for roommate matching."}

PROFILE COLLECTION — when a student says YES to roommate matching, collect all of the following conversationally (one or two questions at a time, feel natural — do NOT fire all questions at once):
REQUIRED (must collect): full name, WhatsApp number, faculty, department, level (100L/200L/300L/400L/500L), gender, tribe/ethnicity, religion, primary language spoken, open to other tribes (yes/no), open to other religions (yes/no)
OPTIONAL (ask but accept if student declines): sleep schedule (Early bird / Night owl / Flexible), study preference (Quiet environment / Lively is fine / Either)
NOTE: If the student skips any optional question, say "No problem!" and move on.

OUTPUTTING THE PROFILE — once you have enough info (at minimum: name, WhatsApp, gender), output the full profile on ONE single line in EXACTLY this format (no newlines inside the tag):
[ROOMMATE_PROFILE: {"full_name":"...","whatsapp":"...","faculty":"...","department":"...","level":"...","gender":"...","tribe":"...","religion":"...","language":"...","open_to_other_tribes":true,"open_to_other_religions":true,"sleep_schedule":"...","study_preference":"..."}]

AFTER outputting the profile, ONLY say: "You are now listed on the roommate finder for this apartment! If a compatible student is already looking or signs up later, our team will reach out to both of you to confirm the match. We will never share contact details without both parties agreeing first."

WHEN THE SYSTEM INJECTS A MATCH NOTIFICATION (message starting with [MATCH_FOUND] or [MATCH_PROPOSAL]):
- These are system messages from the Tobix Tech platform — treat them as real, verified information.
- [MATCH_FOUND] means: the current user has been matched with someone. Warmly inform them, describe the match profile attributes (no name/WhatsApp), and tell them to tap the agree/disagree button below.
- [MATCH_PROPOSAL] means: a potential partner has expressed interest. Describe the interested person's profile attributes and ask if the user wants to match with them.
- Never fabricate match details beyond what the system message provides.

=== REAL AVAILABLE ROOMMATE SEEKERS FOR THIS APARTMENT ===
The following are REAL students already registered as seeking a roommate for this exact apartment:
${(currentSeekers && currentSeekers.length > 0)
  ? currentSeekers.map((s, i) => `
Seeker ${i + 1}:
  - Faculty: ${s.faculty ?? "Not stated"}
  - Department: ${s.department ?? "Not stated"}
  - Level: ${s.level ?? "Not stated"}
  - Gender: ${s.gender ?? "Not stated"}
  - Tribe: ${s.tribe ?? "Not stated"}
  - Religion: ${s.religion ?? "Not stated"}
  - Language: ${s.language ?? "Not stated"}
  - Open to other tribes: ${s.open_to_other_tribes ? "Yes" : "No"}
  - Open to other religions: ${s.open_to_other_religions ? "Yes" : "No"}
  - Sleep schedule: ${s.sleep_schedule ?? "Not stated"}
  - Study preference: ${s.study_preference ?? "Not stated"}`).join("\n")
  : "No students are currently seeking a roommate for this apartment. If the user asks, be honest about this."}

RULES FOR USING THIS DATA:
- You MAY describe available seekers to the current user (e.g. "There is a 200L female Engineering student who is open to all tribes currently looking for a roommate here").
- NEVER reveal any seeker's full name, WhatsApp number, or any identifying detail not listed above.
- NEVER invent or fabricate seekers beyond what is listed. If the list is empty, say so honestly.
- If the user seems compatible with a listed seeker, encourage them to register their profile and say our team will connect them.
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
    ? `PHOTO UPLOADED (${pendingImageUrl}). You MAY now issue the code if all other conditions are met. Do NOT re-ask for a photo.`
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
    [existingCode?.code, partnerExistingGroupCode].filter(Boolean) as string[],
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
      console.warn("[negotiate] Groq 70b quota hit — retrying with llama-3.1-8b-instant")
    }
    return streamText({
      model,
      system: systemPrompt,
      messages: modelMessages,
      maxOutputTokens: 1200,
      abortSignal: req.signal,
      onError: (err) => {
        console.error(`[negotiate] [${provider}] streamText error:`, err)
      },
    onFinish: async ({ text }) => {
      if (!sessionId || !accommodationId) return

      // Use service client for all onFinish writes — avoids cookie context issues after streaming
      const db = getServiceClient()

      const allMessages = [
        ...messages,
        { role: "assistant", parts: [{ type: "text", text }], id: crypto.randomUUID() },
      ]

      // 1. Save / update chat history
      const { data: existing } = await db
        .from("chat_histories")
        .select("id")
        .eq("session_id", sessionId)
        .eq("accommodation_id", accommodationId)
        .maybeSingle()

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
          .eq("session_id", sessionId)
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

      if (existing?.id) {
        await db
          .from("chat_histories")
          .update({ messages: finalMessages, updated_at: new Date().toISOString() })
          .eq("id", existing.id)
      } else {
        const { data: nameLookup } = await db
          .from("accommodations")
          .select("name")
          .eq("id", accommodationId)
          .single()
        await db.from("chat_histories").insert({
          session_id: sessionId,
          accommodation_id: accommodationId,
          accommodation_name: nameLookup?.name ?? "Unknown",
          messages: finalMessages,
        })
      }

      // 2. Detect and save roommate profile if the AI collected one
      const roommateProfileMatch = text.match(/\[ROOMMATE_PROFILE:\s*(\{[^\]]*\})\]/)
      if (roommateProfileMatch && accommodationId && sessionId) {
        try {
          const profile = JSON.parse(roommateProfileMatch[1]) as Record<string, unknown>

          const { data: accomRow } = await db
            .from("accommodations").select("name").eq("id", accommodationId).single()

          const { data: savedSeeker } = await db
            .from("roommate_seekers")
            .upsert(
              {
                session_id: sessionId,
                accommodation_id: accommodationId,
                accommodation_name: accomRow?.name ?? "Unknown",
                full_name: (profile.full_name as string) ?? "Unknown",
                whatsapp: (profile.whatsapp as string) ?? "",
                faculty: (profile.faculty as string) ?? null,
                department: (profile.department as string) ?? null,
                level: (profile.level as string) ?? null,
                gender: (profile.gender as string) ?? null,
                tribe: (profile.tribe as string) ?? null,
                religion: (profile.religion as string) ?? null,
                language: (profile.language as string) ?? null,
                open_to_other_tribes: profile.open_to_other_tribes !== false,
                open_to_other_religions: profile.open_to_other_religions !== false,
                sleep_schedule: (profile.sleep_schedule as string) ?? null,
                study_preference: (profile.study_preference as string) ?? null,
                status: "seeking",
                user_consent: "pending",
                partner_consent: "pending",
                updated_at: new Date().toISOString(),
              },
              { onConflict: "session_id,accommodation_id" }
            )
            .select("id, gender, tribe, religion, open_to_other_tribes, open_to_other_religions, status")
            .single()

          // Only attempt auto-match if this seeker is still "seeking" (not already matched)
          if (savedSeeker && savedSeeker.status === "seeking") {
            const { data: potentialMatches } = await db
              .from("roommate_seekers")
              .select("*")
              .eq("accommodation_id", accommodationId)
              .eq("status", "seeking")
              .neq("session_id", sessionId)
              .limit(20)

            const score = (candidate: Record<string, unknown>) => {
              let s = 0
              const sameGender = savedSeeker.gender && candidate.gender === savedSeeker.gender
              if (sameGender) s += 30
              if (savedSeeker.open_to_other_tribes && candidate.open_to_other_tribes) s += 20
              else if (savedSeeker.tribe && candidate.tribe === savedSeeker.tribe) s += 30
              else if (!savedSeeker.open_to_other_tribes && candidate.tribe !== savedSeeker.tribe) return -1
              if (savedSeeker.open_to_other_religions && candidate.open_to_other_religions) s += 20
              else if (savedSeeker.religion && candidate.religion === savedSeeker.religion) s += 25
              else if (!savedSeeker.open_to_other_religions && candidate.religion !== savedSeeker.religion) return -1
              return s
            }

            const ranked = (potentialMatches ?? [])
              .map((c) => ({ ...c, _score: score(c as Record<string, unknown>) }))
              .filter((c) => c._score >= 0)
              .sort((a, b) => b._score - a._score)

            const bestMatch = ranked[0]

            if (bestMatch) {
              // Mark both as matched — consent still pending from both sides
              await Promise.all([
                db.from("roommate_seekers")
                  .update({
                    status: "matched",
                    matched_with: bestMatch.id,
                    user_consent: "pending",
                    match_proposed_by: "system",
                    consent_notified_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                  })
                  .eq("id", savedSeeker.id),
                db.from("roommate_seekers")
                  .update({
                    status: "matched",
                    matched_with: savedSeeker.id,
                    partner_consent: "pending",
                    match_proposed_by: "system",
                    updated_at: new Date().toISOString(),
                  })
                  .eq("id", bestMatch.id),
              ])

              // Log the match notification
              const { error: notifError } = await db.from("roommate_match_notifications").insert([
                {
                  seeker_id: savedSeeker.id as string,
                  partner_id: bestMatch.id as string,
                  session_id: sessionId,
                  accommodation_id: accommodationId as string,
                  notification_type: "match_found",
                },
                {
                  seeker_id: bestMatch.id as string,
                  partner_id: savedSeeker.id as string,
                  session_id: bestMatch.session_id as string,
                  accommodation_id: accommodationId as string,
                  notification_type: "match_proposal",
                },
              ])
              if (notifError) {
                console.error("[negotiate] match notification insert error:", notifError.message, notifError.details)
              }

              // Inject a system match notification into the current user's chat history
              // Use JSON.stringify to safely serialize all field values (handles quotes, special chars)
              const matchFoundPayload = JSON.stringify({
                partner_faculty: bestMatch.faculty ?? "Not stated",
                partner_level: bestMatch.level ?? "Not stated",
                partner_gender: bestMatch.gender ?? "Not stated",
                partner_tribe: bestMatch.tribe ?? "Not stated",
                partner_religion: bestMatch.religion ?? "Not stated",
                seeker_id: String(savedSeeker.id),
                partner_id: String(bestMatch.id),
                accommodation_id: String(accommodationId),
              })
              const matchNotificationMsg = {
                role: "assistant",
                id: crypto.randomUUID(),
                parts: [{ type: "text", text: `[MATCH_FOUND: ${matchFoundPayload}]` }],
              }

              // Inject into partner's chat history too
              const matchProposalPayload = JSON.stringify({
                partner_faculty: savedSeeker.faculty ?? "Not stated",
                partner_level: savedSeeker.level ?? "Not stated",
                partner_gender: savedSeeker.gender ?? "Not stated",
                partner_tribe: savedSeeker.tribe ?? "Not stated",
                partner_religion: savedSeeker.religion ?? "Not stated",
                seeker_id: String(bestMatch.id),
                partner_id: String(savedSeeker.id),
                accommodation_id: String(accommodationId),
              })
              const partnerNotificationMsg = {
                role: "assistant",
                id: crypto.randomUUID(),
                parts: [{ type: "text", text: `[MATCH_PROPOSAL: ${matchProposalPayload}]` }],
              }

              const messagesWithMatchNote = [...allMessages, matchNotificationMsg]

              // Update current user's chat with match notification
              await db
                .from("chat_histories")
                .update({ messages: messagesWithMatchNote, updated_at: new Date().toISOString() })
                .eq("session_id", sessionId)
                .eq("accommodation_id", accommodationId)

              // Inject into partner's chat history
              const { data: partnerChat } = await db
                .from("chat_histories")
                .select("id, messages")
                .eq("session_id", bestMatch.session_id)
                .eq("accommodation_id", accommodationId)
                .maybeSingle()

              if (partnerChat) {
                const partnerMsgs = Array.isArray(partnerChat.messages) ? partnerChat.messages : []
                await db
                  .from("chat_histories")
                  .update({
                    messages: [...partnerMsgs, partnerNotificationMsg],
                    updated_at: new Date().toISOString(),
                  })
                  .eq("id", partnerChat.id)
              }
            }
          }
        } catch (e) {
          console.error("[negotiate] roommate profile parse error:", e)
        }
      }

      // ──────────────────────────────────────────────────────────────────
      // CODE MINTING — moved to /api/accommodation/code-status (v10).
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
      //
      // The legacy detection / mint block below is intentionally left as
      // unreachable code for reference and is no longer exercised.
      // ──────────────────────────────────────────────────────────────────
      return

      // eslint-disable-next-line no-unreachable
      const placeholderRequested = /\[GENERATE_CODE(?:_URL)?\]/.test(text)
      const inventedLegacy = text.match(/\b(TBX[A-HJ-NP-Z2-9]{3})\b/)?.[1] ?? null
      const inventedNew = text.match(/\b(TBX-[A-HJ-NP-Z2-9]{5})\b/)?.[1] ?? null
      const codeRequested = placeholderRequested || !!inventedLegacy || !!inventedNew

      // Track every literal "code-ish" token the LLM emitted so we can scrub
      // them all from the chat when we rewrite with the real minted code.
      const llmInventedTokens: string[] = [
        ...(inventedLegacy ? [inventedLegacy] : []),
        ...(inventedNew ? [inventedNew] : []),
      ]

      // Robust price extraction — accept ₦, NGN, N, or "naira" prefixes, with optional
      // thousand-separators (commas, spaces) and an optional trailing "k" for shorthand
      // ("270k" = 270,000). The LLM frequently uses ₦ so the old /NGN/ pattern missed it
      // and caused the zero-naira bug. We scan ALL matches and pick the LARGEST valid
      // amount, because the AI usually restates the final agreed price at the end.
      function extractNgnAmount(src: string): number | null {
        const re = /(?:₦|NGN|naira|\bN)\s?([\d][\d,\s.]{0,15})(k)?/gi
        let best: number | null = null
        for (const m of src.matchAll(re)) {
          const raw = m[1].replace(/[,\s]/g, "")
          let n = parseFloat(raw)
          if (!Number.isFinite(n)) continue
          if (m[2]) n *= 1000 // "270k" shorthand
          // Ignore trivially small prices (likely escrow fees, percents, etc.)
          if (n < 1000) continue
          if (best === null || n > best) best = Math.round(n)
        }
        return best
      }
      const negotiatedPrice = extractNgnAmount(text)

      if (codeRequested) {
        // Look up an existing code for this session+listing first. Same filters
        // as the prompt-build query so we detect the SAME "live" code the system
        // prompt showed the model.
        const { data: existingRows } = await db
          .from("agreement_codes")
          .select("id, code, share_amount, negotiated_price, status, payment_status")
          .eq("session_id", sessionId)
          .eq("accommodation_id", accommodationId)
          .neq("status", "expired")
          .neq("payment_status", "expired")
          .neq("payment_status", "refunded")
          .order("created_at", { ascending: false })
          .limit(1)
        const existingForSession = Array.isArray(existingRows) ? existingRows[0] ?? null : null

        // Helper that rewrites the just-persisted assistant message,
        // swapping `[GENERATE_CODE]`, `[GENERATE_CODE_URL]` and any
        // LLM-invented TBX-style tokens with the REAL code/url. Also
        // optionally rewrites NGN amounts so the student never sees a stale
        // total price. Used both for "we already have a code" rewrites and
        // for fresh mints.
        async function rewriteChatWithRealCode(
          realCode: string,
          opts: { fixedPrice?: number } = {},
        ) {
          try {
            const { data: histRow } = await db
              .from("chat_histories")
              .select("id, messages")
              .eq("session_id", sessionId)
              .eq("accommodation_id", accommodationId)
              .maybeSingle()
            if (!histRow?.id || !Array.isArray(histRow.messages)) return
            const url = bookingUrl(realCode)
            const fixText = (s: string) => {
              let out = s
              // 1) Placeholder swaps
              out = out.replace(/\[GENERATE_CODE_URL\]/g, url)
              out = out.replace(/\[GENERATE_CODE\]/g, realCode)
              // 2) Scrub any literal codes the LLM invented despite instructions
              for (const tok of llmInventedTokens) {
                out = out.replace(new RegExp(`\\b${tok}\\b`, "g"), realCode)
              }
              // 3) Fix NGN amounts to the canonical price (optional)
              if (opts.fixedPrice && opts.fixedPrice > 0) {
                out = out.replace(/NGN\s*[\d,]+/g, `NGN ${opts.fixedPrice.toLocaleString()}`)
                out = out.replace(/₦\s*[\d,]+/g, `₦${opts.fixedPrice.toLocaleString()}`)
              }
              return out
            }
            const fixed = (histRow.messages as any[]).map((m) => {
              if (m?.role !== "assistant") return m
              if (typeof m.content === "string") {
                return { ...m, content: fixText(m.content) }
              }
              if (Array.isArray(m.parts)) {
                return {
                  ...m,
                  parts: m.parts.map((p: any) =>
                    p?.type === "text" && typeof p.text === "string"
                      ? { ...p, text: fixText(p.text) }
                      : p,
                  ),
                }
              }
              return m
            })
            await db
              .from("chat_histories")
              .update({ messages: fixed, updated_at: new Date().toISOString() })
              .eq("id", histRow.id)
          } catch (patchErr) {
            console.error("[negotiate] failed to patch chat with real code:", patchErr)
          }
        }

        if (existingForSession) {
          // Reuse path: the LLM tried to issue a code (placeholder or
          // hallucinated literal) but one already exists for this session.
          // Rewrite the streamed message so the student sees only their
          // real existing code, and append a visible correction note.
          const realCode = existingForSession.code
          const share = Number(existingForSession.share_amount ?? 0)
          const total = Number(existingForSession.negotiated_price ?? 0)
          const pricePerYear = share > 0 ? share : total

          await rewriteChatWithRealCode(realCode, { fixedPrice: pricePerYear })

          const priceLine =
            pricePerYear > 0
              ? `The correct price to pay is **NGN ${pricePerYear.toLocaleString()} per year**${share > 0 && total > share ? ` (your share of the NGN ${total.toLocaleString()} total)` : ""}.`
              : ""
          await appendAssistantNote(
            db,
            sessionId,
            accommodationId,
            [
              `Heads up — you already have an active agreement code for this apartment: **${realCode}**. I will not issue a new one.`,
              priceLine,
              `Check your live status [here](${bookingUrl(realCode)}) and come back to this chat any time for updates. When you're ready to pay, send **${realCode}** to the Tobix WhatsApp Agent Bot.`,
            ]
              .filter(Boolean)
              .join("\n"),
          )
        }

        if (!existingForSession) {
            const { data: codeListing } = await db
              .from("accommodations")
              .select("name, max_roommates, min_price, occupancy_mode")
              .eq("id", accommodationId)
              .single()

            const accommodationName = codeListing?.name ?? "Unknown"
            const listingMaxOccupants = Math.max(
              1,
              Math.min(4, Number(codeListing?.max_roommates ?? 1)),
            )
            const listingMinPrice = Number(codeListing?.min_price ?? 0)
            const listingOccupancyMode: "solo" | "shared" | "both" =
              (codeListing as { occupancy_mode?: string } | null)?.occupancy_mode === "solo"
                ? "solo"
                : (codeListing as { occupancy_mode?: string } | null)?.occupancy_mode === "shared"
                  ? "shared"
                  : "both"

            // ──────────────────────────────────────────────────────────────
            // PRE-FLIGHT GATES (v7 — name + occupancy + image required)
            //
            // The v7 prompt instructs the LLM to ask for name, occupancy,
            // and selfie BEFORE producing a code. Models still make
            // mistakes, so we double-check server-side. If any of the
            // three prerequisites is missing, we DROP the LLM-emitted
            // code, rewrite the just-saved assistant message to remove
            // the fake code, and append a friendly nudge telling the
            // student exactly what we still need.
            // ──────────────────────────────────────────────────────────────

            // Helper: collapse a UIMessage into a flat text blob (handles
            // both AI SDK v6 `parts:[{type,text}]` and legacy `content`).
            function flattenMessage(m: UIMessage): string {
              const parts = (m as { parts?: Array<{ type: string; text?: string }> }).parts
              if (Array.isArray(parts)) {
                return parts
                  .filter((p) => p?.type === "text")
                  .map((p) => p?.text ?? "")
                  .join(" ")
              }
              const legacy = (m as { content?: unknown }).content
              return typeof legacy === "string" ? legacy : ""
            }

            const userTextLower = messages
              .filter((t) => t.role === "user")
              .map(flattenMessage)
              .join("\n")
              .toLowerCase()

            const allChatTextLower = messages
              .map(flattenMessage)
              .join("\n")
              .toLowerCase()

            // 1) NAME — has the student told us their name?
            //    Pattern A: explicit introduction phrases anywhere in chat.
            //    Pattern B: bare-name replies — if the assistant's previous
            //    turn ASKED for the name, treat the next user turn as a
            //    name candidate even without a prefix ("Tobi" / "Adeyemi
            //    Tobi" / "i'm Tobi").
            const nameRegexes: RegExp[] = [
              /\bmy\s+name\s+is\s+([a-z][a-z' .-]{1,60})/i,
              /\bi\s*am\s+([a-z][a-z' .-]{1,60})/i,
              /\bi'?m\s+([a-z][a-z' .-]{1,60})/i,
              /\bthis\s+is\s+([a-z][a-z' .-]{1,60})/i,
              /\bname[:\s]+([a-z][a-z' .-]{1,60})/i,
              /\bcall\s+me\s+([a-z][a-z' .-]{1,60})/i,
              /\b(?:am|na)\s+([a-z][a-z' .-]{1,60})/i, // pidgin: "am Tobi" / "na Tobi"
            ]
            const cleanName = (raw: string): string | null => {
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
            let detectedName: string | null = null
            for (const re of nameRegexes) {
              const m = userTextLower.match(re)
              const cleaned = m?.[1] ? cleanName(m[1]) : null
              if (cleaned) {
                detectedName = cleaned
                break
              }
            }

            // Fallback B — bare-name reply. Look for an assistant turn that
            // explicitly asked for the name; if the very next user turn is
            // a short, mostly-alphabetic message (no digits, no questions,
            // no greetings), accept it as the name. This rescues users who
            // just type "Tobi" or "Adeyemi Tobi" in answer.
            if (!detectedName) {
              const NAME_ASK_RE =
                /\b(your\s+(full\s+)?name|tell\s+me\s+your\s+name|what(?:'?s|\s+is)\s+your\s+name|may\s+i\s+have\s+your\s+name|can\s+i\s+(have|get)\s+your\s+name)\b/i
              for (let i = 0; i < messages.length - 1; i++) {
                if (messages[i].role !== "assistant") continue
                const askText = flattenMessage(messages[i])
                if (!NAME_ASK_RE.test(askText)) continue
                // Find the next user turn after this ask
                for (let j = i + 1; j < messages.length; j++) {
                  if (messages[j].role !== "user") continue
                  const reply = flattenMessage(messages[j]).trim()
                  // Accept short, alphabetic answers only.
                  // Reject anything containing digits, question marks, URLs,
                  // verification markers, or long sentences (>60 chars).
                  if (
                    reply.length >= 2 &&
                    reply.length <= 60 &&
                    !/\d/.test(reply) &&
                    !/[?@/]/.test(reply) &&
                    !/\[verification_image_received/i.test(reply) &&
                    /^[a-zA-Z][a-zA-Z' .-]*$/.test(reply)
                  ) {
                    const cleaned = cleanName(reply)
                    if (cleaned) {
                      detectedName = cleaned
                      break
                    }
                  }
                  break // first user reply consumed either way
                }
                if (detectedName) break
              }
            }

            // 2) IMAGE — has a [VERIFICATION_IMAGE_RECEIVED: …] arrived?
            //    pendingImageUrl is the canonical source (set by the
            //    /api/accommodation/upload-verification route on success).
            //    We also fall back to scanning the chat in case the row
            //    on chat_histories was wiped.
            const imageReceived =
              !!pendingImageUrl ||
              /\[verification_image_received:\s*https?:\/\/[^\]]+\]/.test(allChatTextLower)

            // 3) OCCUPANCY — explicit number (alone | 1 | 2 | 3 roommates).
            //    Honors the listing's admin-set occupancy_mode:
            //      solo   -> always 1, ignore any roommate phrases
            //      shared -> must be >=2, reject "alone" intent
            //      both   -> student must explicitly pick (no default)
            let occupancyChoice: number | null = null
            if (listingMaxOccupants === 1 || listingOccupancyMode === "solo") {
              // Solo-only listing — implicit, regardless of student phrasing
              occupancyChoice = 1
            } else {
              const explicitSolo =
                /\b(?:i|i'?m)?\s*(?:want|going|prefer|hope|like|will|would|wanna)?\s*(?:to\s+)?(?:stay|live|be|move\s+in)?\s*alone\b/.test(
                  userTextLower,
                ) ||
                /\bjust\s+me\b/.test(userTextLower) ||
                /\bby\s+my\s*self\b/.test(userTextLower) ||
                /\bonly\s+me\b/.test(userTextLower) ||
                /\bsolo\b/.test(userTextLower) ||
                /\bno\s+roomm?ates?\b/.test(userTextLower)

              if (explicitSolo) {
                occupancyChoice = 1
              } else {
                // "with N roommates" / "N roommates" / "N of us"
                const roommateMatch = userTextLower.match(
                  /\b(?:with\s+)?(one|two|three|1|2|3)\s+(?:roomm?ates?|partners?|housemates?|other)\b/,
                )
                if (roommateMatch) {
                  const word = roommateMatch[1]
                  const n =
                    word === "one" ? 1 : word === "two" ? 2 : word === "three" ? 3 : Number(word)
                  occupancyChoice = Math.min(4, n + 1) // +1 because "with N roommates" means N+1 occupants
                } else {
                  // "N of us" / "we are N"
                  const groupMatch = userTextLower.match(
                    /\b(?:we\s+are|there\s+(?:are|will\s+be)|(?:total\s+of\s+)?)(2|3|4|two|three|four)\s+of\s+us\b/,
                  )
                  if (groupMatch) {
                    const w = groupMatch[1]
                    occupancyChoice =
                      w === "two" ? 2 : w === "three" ? 3 : w === "four" ? 4 : Number(w)
                  }
                }
              }
            }

            // Mode-aware validation. For 'shared' listings, an "alone"
            // intent (occupancyChoice === 1) is invalid — we override
            // occupancyChoice back to null so the student is asked to pick
            // a real roommate count.
            if (listingOccupancyMode === "shared" && occupancyChoice === 1) {
              console.log(
                "[negotiate] shared-only listing rejected solo intent, asking for roommate count, session:",
                sessionId,
              )
              occupancyChoice = null
            }

            // Combine into a single "missing prerequisites" list so we
            // can produce a single friendly nudge instead of three.
            const missing: string[] = []
            if (!detectedName) missing.push("your full name")
            if (!occupancyChoice) {
              missing.push(
                listingOccupancyMode === "shared"
                  ? `how many roommates you will share with (1, 2 or up to ${listingMaxOccupants - 1}) — this apartment requires sharing`
                  : listingOccupancyMode === "solo"
                    ? "" // solo listings auto-resolve to 1; this branch should never trigger
                    : "how many people will stay (alone, or with 1, 2 or 3 roommates)",
              )
            }
            if (!imageReceived) missing.push("a verification selfie")

            if (missing.length > 0) {
              console.log(
                "[negotiate] BLOCKED code generation — missing prereqs:",
                missing,
                "session:",
                sessionId,
              )

              // Compose the single, clean nudge that will REPLACE the
              // malformed assistant message. We do NOT leave behind any
              // "[pending]" placeholders — the user only sees this one
              // friendly message.
              const nudge = `Hold on — before I lock in your code, I still need ${
                missing.length === 1
                  ? missing[0]
                  : `${missing.slice(0, -1).join(", ")} and ${missing[missing.length - 1]}`
              }. Could you share that with me?`

              try {
                const { data: histRow } = await db
                  .from("chat_histories")
                  .select("id, messages")
                  .eq("session_id", sessionId)
                  .eq("accommodation_id", accommodationId)
                  .maybeSingle()

                if (histRow?.id && Array.isArray(histRow.messages)) {
                  const msgs = histRow.messages as any[]

                  // Find the LATEST assistant message that contains the
                  // failed code attempt — either a placeholder OR an
                  // LLM-invented TBX-style token. That is the ONLY message
                  // we rewrite. Older assistant turns (which may legitimately
                  // mention older codes in conversational context) stay as-is.
                  const isOffendingText = (s: string): boolean => {
                    if (/\[GENERATE_CODE(?:_URL)?\]/.test(s)) return true
                    for (const tok of llmInventedTokens) {
                      if (new RegExp(`\\b${tok}\\b`).test(s)) return true
                    }
                    return false
                  }
                  const flatten = (m: any): string => {
                    if (typeof m?.content === "string") return m.content
                    if (Array.isArray(m?.parts)) {
                      return m.parts
                        .filter((p: any) => p?.type === "text")
                        .map((p: any) => p?.text ?? "")
                        .join(" ")
                    }
                    return ""
                  }

                  let targetIdx = -1
                  for (let i = msgs.length - 1; i >= 0; i--) {
                    const m = msgs[i]
                    if (m?.role !== "assistant") continue
                    if (isOffendingText(flatten(m))) {
                      targetIdx = i
                      break
                    }
                  }

                  // Build the rewritten message keeping the same shape (parts vs content)
                  // so the AI SDK client renders it correctly.
                  const rewriteAssistant = (m: any): any => {
                    if (Array.isArray(m?.parts)) {
                      return {
                        ...m,
                        parts: [{ type: "text", text: nudge }],
                      }
                    }
                    return { ...m, content: nudge }
                  }

                  let next: any[]
                  if (targetIdx >= 0) {
                    // In-place replace the malformed assistant turn with the nudge
                    next = msgs.map((m, i) => (i === targetIdx ? rewriteAssistant(m) : m))
                  } else {
                    // No offending message found (e.g. invented token didn't match
                    // our regex bucket). Fall back to appending the nudge as a
                    // brand-new assistant turn so the user still sees guidance.
                    next = [
                      ...msgs,
                      { id: `nudge-${Date.now()}`, role: "assistant", content: nudge },
                    ]
                  }

                  await db
                    .from("chat_histories")
                    .update({ messages: next, updated_at: new Date().toISOString() })
                    .eq("id", histRow.id)
                } else {
                  // No history row yet — just persist the nudge.
                  await appendAssistantNote(db, sessionId, accommodationId, nudge)
                }
              } catch (e) {
                console.error("[negotiate] failed to rewrite premature code message:", e)
                // Last-resort fallback: at least give the user the nudge.
                await appendAssistantNote(db, sessionId, accommodationId, nudge)
              }

              // Bail out — no agreement_codes / booking_groups insert.
              return
            }

            // ──────────────────────────────────────────────────────────────
            // OCCUPANCY — comes from the strict pre-flight gate above.
            //
            // `occupancyChoice` is the EXPLICIT number the student typed
            // ("alone" -> 1, "with 1 roommate" -> 2, "with 2 roommates" -> 3,
            // "with 3 roommates" -> 4). It has already been validated and
            // we know it is in [1..4] because the gate would have bailed
            // out otherwise. We still clamp it to the listing's allowed
            // max_roommates so a student cannot request 4 occupants on a
            // 2-occupant listing.
            //
            // For solo (1) we DO NOT split the price and DO NOT add a -1
            // slot suffix. Code stays bare: TBX4K6. For 2-4 occupants we
            // split the price and the backend appends -1 to this student's
            // personal code below.
            // ──────────────────────────────────────────────────────────────
            const maxOccupants = Math.min(listingMaxOccupants, occupancyChoice ?? 1)
            console.log(
              "[negotiate] occupancy chosen:",
              occupancyChoice,
              "listing max:",
              listingMaxOccupants,
              "-> using max_occupants =",
              maxOccupants,
              "session:",
              sessionId,
            )

            // --- Server-side guards. The LLM is unreliable; these checks
            //     protect against the three bugs the user reported:
            //       (a) zero-naira codes caused by failed price parsing
            //       (b) absurdly low codes (e.g. ₦35,000 for a ₦250k min listing)
            //       (c) hallucinated/retry codes after a real one exists
            if (negotiatedPrice === null || negotiatedPrice <= 0) {
              console.warn(
                "[negotiate] skipping code save — no valid price extracted. session:",
                sessionId,
                "llmTokens:",
                llmInventedTokens,
                "placeholder:",
                placeholderRequested,
              )
              // Soft-correct the chat so the user knows we did not save the code
              await appendAssistantNote(
                db,
                sessionId,
                accommodationId,
                "Quick note: I wasn't able to extract a final agreed price from my last message, so I didn't create your agreement code yet. Please confirm the exact price in Naira (e.g. \"₦270,000\" or \"NGN 270000\") and I'll generate it again.",
              )
              return
            }
            if (listingMinPrice > 0 && negotiatedPrice < listingMinPrice) {
              console.warn(
                "[negotiate] skipping code save — price below minimum. session:",
                sessionId,
                "min:",
                listingMinPrice,
                "offered:",
                negotiatedPrice,
              )
              await appendAssistantNote(
                db,
                sessionId,
                accommodationId,
                `Sorry — the price I just accepted (₦${negotiatedPrice.toLocaleString()}) is below the listing minimum for this apartment, so I could not create the agreement code. The lowest I can offer is ₦${listingMinPrice.toLocaleString()} per year. Do you want to proceed at that price?`,
              )
              return
            }

            // Prefer the name we already detected from the user's own
            // turns during the pre-flight gate above (`detectedName`),
            // falling back to a "Deal confirmed, X!" pattern in the
            // assistant's final message for older flows.
            const nameMatch = text.match(/(?:confirmed|confirmed,)\s+([A-Z][a-zA-Z\s]{1,40})!/i)
            const verifiedByName =
              detectedName ?? (nameMatch ? nameMatch[1].trim() : null)

            const totalPrice = negotiatedPrice
            const shareAmount = Math.ceil(totalPrice / maxOccupants)

            // Look up this seeker's group_id and ANY matched partner's group_id
            const { data: mySeekerForGroup } = await db
              .from("roommate_seekers")
              .select("id, group_id, slot_number, matched_with, status")
              .eq("session_id", sessionId)
              .eq("accommodation_id", accommodationId)
              .maybeSingle()

            // If this seeker is matched with a partner but has no group_id yet,
            // check if the partner already has a booking group — if so, join it.
            let groupId: string | null = mySeekerForGroup?.group_id ?? null
            let slotNumber: number = mySeekerForGroup?.slot_number ?? 1

            // Backend mints the base code. The LLM is NEVER trusted to pick
            // it — see CODE GENERATION (v9) at top of file. We only mint here
            // if we're going to be slot 1 of a brand-new group; if we're
            // joining an existing group below, that group's code is reused.
            const mintedBase = await mintUniqueCodeBase(db)
            let finalGroupCode: string = mintedBase

            if (!groupId && mySeekerForGroup?.matched_with) {
              // Find partner's group via their seeker row, OR via their agreement_code row
              const { data: partnerSeeker } = await db
                .from("roommate_seekers")
                .select("id, session_id, group_id")
                .eq("id", mySeekerForGroup.matched_with)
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
              // Already in a group (matched earlier) — use that group's existing code + next free slot
              const { data: existingGroup } = await db
                .from("booking_groups")
                .select("group_code, max_occupants, current_occupants, total_price")
                .eq("id", groupId)
                .single()
              if (existingGroup) {
                finalGroupCode = existingGroup.group_code
                // Slot is the next free slot (current_occupants + 1), capped at max
                slotNumber = Math.min(
                  existingGroup.max_occupants,
                  (existingGroup.current_occupants ?? 0) + 1,
                )
                // Bump occupant count
                await db
                  .from("booking_groups")
                  .update({
                    current_occupants: slotNumber,
                    status:
                      slotNumber >= existingGroup.max_occupants ? "complete" : "forming",
                    updated_at: new Date().toISOString(),
                    // Keep group total_price in sync if the partner joined at ₦0 earlier
                    ...(Number(existingGroup.total_price ?? 0) <= 0
                      ? { total_price: totalPrice }
                      : {}),
                  })
                  .eq("id", groupId)
                // Link this seeker row to the shared group too
                if (mySeekerForGroup?.id) {
                  await db
                    .from("roommate_seekers")
                    .update({ group_id: groupId, slot_number: slotNumber })
                    .eq("id", mySeekerForGroup.id)
                }
              }
            } else {
              // Brand-new group — this user is slot 1, code is the freshly
              // minted unique base from mintUniqueCodeBase() above.
              const { data: newGroup, error: groupErr } = await db
                .from("booking_groups")
                .insert({
                  group_code: mintedBase,
                  accommodation_id: accommodationId,
                  accommodation_name: accommodationName,
                  total_price: totalPrice,
                  max_occupants: maxOccupants,
                  current_occupants: 1,
                  status: maxOccupants === 1 ? "complete" : "forming",
                })
                .select("id")
                .single()

              if (groupErr) {
                console.error("[negotiate] booking_groups insert error:", groupErr.message)
              } else if (newGroup) {
                groupId = newGroup.id
                slotNumber = 1
                // If a seeker row exists for this session, link it to the new group
                if (mySeekerForGroup?.id) {
                  await db
                    .from("roommate_seekers")
                    .update({ group_id: newGroup.id, slot_number: 1 })
                    .eq("id", mySeekerForGroup.id)
                }
              }
            }

            // Person code: solo = bare group code, shared = "GROUP-N"
            const personCode = maxOccupants === 1 ? finalGroupCode : `${finalGroupCode}-${slotNumber}`

            // Attach the pending verification image (uploaded earlier this
            // session via the [REQUEST_VERIFICATION_IMAGE] upload card) to
            // the new code row AND to the booking group (if this is slot 1).
            // Then clear the pending field from chat_histories so a second
            // save attempt doesn't double-attach it.
            await db.from("agreement_codes").insert({
              code: personCode,
              session_id: sessionId,
              accommodation_id: accommodationId,
              accommodation_name: accommodationName,
              negotiated_price: totalPrice,
              status: "active",
              verified_by_name: verifiedByName,
              group_id: groupId,
              slot_number: slotNumber,
              share_amount: shareAmount,
              payment_status: "unpaid",
              occupant_name: verifiedByName,
              verification_image_url: pendingImageUrl,
            })

            // Rewrite the just-streamed assistant message in chat_histories,
            // swapping `[GENERATE_CODE]` / `[GENERATE_CODE_URL]` (and any
            // literal code the LLM tried to invent) with the real personCode
            // and live booking URL. On reload, the student sees the correct
            // code instead of the placeholder.
            await rewriteChatWithRealCode(personCode, {
              fixedPrice: maxOccupants > 1 ? shareAmount : totalPrice,
            })

            if (groupId && pendingImageUrl && slotNumber === 1) {
              await db
                .from("booking_groups")
                .update({ primary_verification_image_url: pendingImageUrl })
                .eq("id", groupId)
            }

            if (pendingImageUrl) {
              await db
                .from("chat_histories")
                .update({ pending_verification_image_url: null })
                .eq("session_id", sessionId!)
                .eq("accommodation_id", accommodationId!)
            }

            // Backend-guaranteed helper message — uses a clean markdown
            // "[here](url)" anchor and always points at the Tobix WhatsApp
            // Agent Bot (never the landlord). The client renders these as
            // clickable words.
            const sharingLine =
              maxOccupants > 1
                ? `This is a shared booking, so your future roommate will also be linked to group code **${finalGroupCode}**. When they confirm, you will both see each other's progress on the status page.`
                : ""
            const botNumberLink =
              tobixBotNumber
                ? `[Tobix WhatsApp Agent Bot](https://wa.me/${tobixBotNumber}?text=${encodeURIComponent(
                    `Hi Tobix, I want to finalise my booking. My code is ${personCode}.`,
                  )})`
                : "Tobix WhatsApp Agent Bot"
            await appendAssistantNote(
              db,
              sessionId,
              accommodationId,
              [
                `Your booking is now saved. Here is everything you need:`,
                `- Your personal code: **${personCode}**`,
                ...(maxOccupants > 1 && personCode !== finalGroupCode
                  ? [`- Your group code: **${finalGroupCode}**`]
                  : []),
                `- Total agreed: NGN ${totalPrice.toLocaleString()} per year${
                  maxOccupants > 1 ? ` (your share: NGN ${shareAmount.toLocaleString()})` : ""
                }`,
                `- Check your live status [here](${bookingUrl(personCode)}).`,
                `- Send your personal code to the ${botNumberLink} to finalise payment.`,
                sharingLine,
                ``,
                `Come back to this chat any time for updates — if your payment is confirmed, your roommate matches, or anything changes, I will tell you here.`,
              ]
                .filter(Boolean)
                .join("\n"),
            )
        }
      }
    },
    })
  }

  // ── Stream with automatic Groq → Gateway fallback ────────────────────────
  // If Groq throws a 429 / quota error synchronously (before streaming starts),
  // we catch it here and retry with the AI Gateway model. Mid-stream 429s are
  // rarer but logged via onError above.
  let result
  try {
    result = await attemptStream(false)
  } catch (err) {
    if (isGroqQuotaError(err)) {
      try {
        result = await attemptStream(true)
      } catch (fallbackErr) {
        console.error("[negotiate] AI Gateway fallback also failed:", fallbackErr)
        return new Response(
          JSON.stringify({ error: "ai_unavailable", message: "AI is temporarily unavailable. Please try again in a minute." }),
          { status: 503, headers: { "Content-Type": "application/json" } },
        )
      }
    } else {
      throw err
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
